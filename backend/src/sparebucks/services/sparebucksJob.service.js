const crypto = require('crypto');
const env = require('../../config/env');
const { createNotification } = require('../../services/notification.service');
const { NOTIFICATION_TYPES } = require('../../constants/statuses');
const SpareBucksJob = require('../models/SpareBucksJob');
const PurchaseOrder = require('../models/PurchaseOrder');
const Settlement = require('../models/Settlement');
const {
  JOB_TYPES,
  JOB_STATUSES,
  PURCHASE_APPROVAL_STATUSES,
  SETTLEMENT_STATUSES,
} = require('../constants');
const { generateId } = require('../crypto');
const { withSession } = require('../txHelper');
const { reconcileGlobalLedger } = require('./ledger.service');

const WORKER_ID = `worker-${process.pid}-${crypto.randomBytes(3).toString('hex')}`;
const LEASE_TIMEOUT_MS = 2 * 60 * 1000;
let workerTimer = null;
let isDraining = false;

/**
 * Enqueues a persistent, idempotent background job stored in MongoDB.
 * Survives server restarts on Render / Atlas without requiring Redis.
 */
async function enqueueJob({ type, idempotencyKey, payload = {}, nextRunAt = new Date(), maxAttempts = 5, session = null }) {
  try {
    const existing = await SpareBucksJob.findOne({ idempotencyKey }, null, withSession({}, session)).lean();
    if (existing) return existing;

    const [created] = await SpareBucksJob.create(
      [
        {
          jobId: generateId('JOB'),
          type,
          idempotencyKey,
          payload,
          nextRunAt,
          maxAttempts,
          status: JOB_STATUSES.PENDING,
        },
      ],
      withSession({}, session)
    );
    return created;
  } catch (err) {
    if (err?.code === 11000) {
      return SpareBucksJob.findOne({ idempotencyKey }).lean();
    }
    throw err;
  }
}

async function claimNextJob(now = new Date()) {
  const staleLeaseCutoff = new Date(now.getTime() - LEASE_TIMEOUT_MS);
  return SpareBucksJob.findOneAndUpdate(
    {
      $or: [
        { status: { $in: [JOB_STATUSES.PENDING, JOB_STATUSES.FAILED] }, nextRunAt: { $lte: now } },
        { status: JOB_STATUSES.PROCESSING, lockedAt: { $lte: staleLeaseCutoff } },
      ],
    },
    {
      $set: {
        status: JOB_STATUSES.PROCESSING,
        lockedAt: now,
        lockedBy: WORKER_ID,
      },
      $inc: { attempts: 1 },
    },
    {
      sort: { nextRunAt: 1 },
      new: true,
    }
  );
}

async function handleJob(job) {
  const { computeSettlementEligibility } = require('./purchaseOrder.service');
  const { processSettlementById } = require('./settlement.service');
  const { processRefundForOrder } = require('./refund.service');

  switch (job.type) {
    case JOB_TYPES.HOLDING_PERIOD_CHECK: {
      const order = await PurchaseOrder.findOne({ orderId: job.payload.orderId });
      if (!order) return { skipped: true, reason: 'Order missing' };

      const eligibility = computeSettlementEligibility(order);
      if (eligibility.eligible) {
        order.settlementEligibility = 'eligible';
        await order.save();
        await createNotification({
          userId: order.dealerId,
          type: NOTIFICATION_TYPES.WALLET_SETTLEMENT,
          title: 'Funds Eligible for Settlement',
          message: `Order ${order.orderId} passed the 48-hour hold and purchase approval. Choose Marketplace or Bank Settlement.`,
          link: '/supplier/transactions',
        });
        return { orderId: order.orderId, state: 'eligible' };
      }

      if (eligibility.state === 'awaiting_approval') {
        order.settlementEligibility = 'awaiting_approval';
        order.approvalEscalated = true;
        order.approvalEscalatedAt = order.approvalEscalatedAt || new Date();
        await order.save();
        await Promise.all([
          createNotification({
            userId: order.buyerId,
            type: NOTIFICATION_TYPES.APPROVAL_ESCALATED,
            title: 'Purchase Approval Overdue — Funds Restricted',
            message: `Order ${order.orderId} passed 48h but approval is still pending. Funds remain restricted and escalated.`,
            link: '/factory/transactions',
          }),
          createNotification({
            userId: order.dealerId,
            type: NOTIFICATION_TYPES.APPROVAL_ESCALATED,
            title: 'Order Restricted — Awaiting Approval',
            message: `Order ${order.orderId} passed 48h but buyer approval is still pending. Funds remain held.`,
            link: '/supplier/transactions',
          }),
        ]);
        return { orderId: order.orderId, state: 'awaiting_approval', escalated: true };
      }

      order.settlementEligibility = eligibility.state;
      await order.save();
      return { orderId: order.orderId, state: eligibility.state, reasons: eligibility.reasons };
    }

    case JOB_TYPES.APPROVAL_DEADLINE_CHECK: {
      const order = await PurchaseOrder.findOne({ orderId: job.payload.orderId });
      if (!order) return { skipped: true };
      if (order.purchaseApprovalStatus !== PURCHASE_APPROVAL_STATUSES.PENDING) {
        return { skipped: true, approvalStatus: order.purchaseApprovalStatus };
      }
      order.approvalEscalated = true;
      order.approvalEscalatedAt = order.approvalEscalatedAt || new Date();
      await order.save();
      await createNotification({
        userId: order.buyerId,
        type: NOTIFICATION_TYPES.APPROVAL_ESCALATED,
        title: 'Approval Deadline Reached',
        message: `Purchase approval for order ${order.orderId} is still pending past deadline and has been escalated.`,
        link: '/factory/transactions',
      });
      return { escalated: true, orderId: order.orderId };
    }

    case JOB_TYPES.SETTLEMENT_PROCESS: {
      return processSettlementById(job.payload.settlementId);
    }

    case JOB_TYPES.REFUND_PROCESS: {
      return processRefundForOrder({
        orderId: job.payload.orderId,
        reason: job.payload.reason,
      });
    }

    case JOB_TYPES.RETRY_FAILED_TRANSACTION: {
      const settlement = await Settlement.findOne({ settlementId: job.payload.settlementId });
      if (!settlement || settlement.status !== SETTLEMENT_STATUSES.FAILED) {
        return { skipped: true, reason: 'Settlement not in failed state' };
      }
      settlement.status = SETTLEMENT_STATUSES.PENDING;
      settlement.retryCount += 1;
      await settlement.save();
      return processSettlementById(settlement.settlementId);
    }

    case JOB_TYPES.PAYMENT_RECONCILIATION: {
      const ledgerCheck = await reconcileGlobalLedger();
      return {
        checkedAt: new Date().toISOString(),
        ledgerBalanced: ledgerCheck.balanced,
        totalDebits: ledgerCheck.totalDebits,
        totalCredits: ledgerCheck.totalCredits,
        entryCount: ledgerCheck.entryCount,
      };
    }

    default:
      throw new Error(`Unknown SpareBucks job type: ${job.type}`);
  }
}

/**
 * Processes due persistent jobs up to maxJobs. Safe to invoke concurrently or from tests.
 */
async function processDueJobs({ maxJobs = 25, now = new Date() } = {}) {
  const results = [];
  for (let i = 0; i < maxJobs; i += 1) {
    const job = await claimNextJob(now);
    if (!job) break;

    try {
      const outcome = await handleJob(job);
      await SpareBucksJob.updateOne(
        { _id: job._id },
        {
          $set: {
            status: JOB_STATUSES.COMPLETED,
            result: outcome,
            completedAt: new Date(),
            lockedAt: null,
            lockedBy: null,
          },
        }
      );
      results.push({ jobId: job.jobId, type: job.type, status: 'completed', outcome });
    } catch (err) {
      const deadLetter = job.attempts >= job.maxAttempts;
      const backoffMs = Math.min(60 * 60 * 1000, 15_000 * 2 ** (job.attempts - 1));
      await SpareBucksJob.updateOne(
        { _id: job._id },
        {
          $set: {
            status: deadLetter ? JOB_STATUSES.DEAD_LETTER : JOB_STATUSES.FAILED,
            lastError: err.message,
            nextRunAt: new Date(Date.now() + backoffMs),
            lockedAt: null,
            lockedBy: null,
          },
        }
      );
      results.push({
        jobId: job.jobId,
        type: job.type,
        status: deadLetter ? 'dead_letter' : 'failed',
        error: err.message,
      });
    }
  }
  return results;
}

function startSpareBucksWorker(intervalMs = 30_000) {
  if (env.NODE_ENV === 'test' || workerTimer) return;
  workerTimer = setInterval(async () => {
    if (isDraining) return;
    isDraining = true;
    try {
      await processDueJobs({ maxJobs: 20 });
    } catch (err) {
      console.error('[SpareBucks Worker] Error:', err.message);
    } finally {
      isDraining = false;
    }
  }, intervalMs);
  if (typeof workerTimer.unref === 'function') workerTimer.unref();
}

function stopSpareBucksWorker() {
  if (workerTimer) {
    clearInterval(workerTimer);
    workerTimer = null;
  }
}

module.exports = {
  enqueueJob,
  processDueJobs,
  startSpareBucksWorker,
  stopSpareBucksWorker,
};
