const AppError = require('../../utils/AppError');
const { parsePagination, buildPaginationMeta } = require('../../utils/pagination');
const { createNotification } = require('../../services/notification.service');
const { NOTIFICATION_TYPES } = require('../../constants/statuses');
const PurchaseOrder = require('../models/PurchaseOrder');
const Settlement = require('../models/Settlement');
const WalletTransaction = require('../models/WalletTransaction');
const {
  DEALER_SETTLEMENT_PREFERENCES,
  PURCHASE_APPROVAL_STATUSES,
  RESERVATION_STATUSES,
  SETTLEMENT_METHODS,
  SETTLEMENT_STATUSES,
  WALLET_TXN_TYPES,
  TXN_DIRECTIONS,
  WALLET_TXN_STATUSES,
  LEDGER_ACCOUNT_TYPES,
  LEDGER_REFERENCE_TYPES,
  JOB_TYPES,
} = require('../constants');
const { paiseToSpareBucksFloor } = require('../money');
const { generateId } = require('../crypto');
const { withOptionalTransaction, withSession } = require('../txHelper');
const { postDoubleEntry } = require('./ledger.service');
const { getVerifiedBankAccountForPayout } = require('./bankAccount.service');
const paymentGateway = require('./paymentGateway.service');
const { enqueueJob } = require('./sparebucksJob.service');

async function listDealerSettlements({ dealerId, query = {} }) {
  const { page, limit, skip } = parsePagination(query, 20, 100);
  const filter = { dealerId };
  if (query.status) filter.status = query.status;

  const [items, total] = await Promise.all([
    Settlement.find(filter)
      .populate('bankAccountId', 'bankName accountHolderName maskedAccountNumber maskedIFSC verificationStatus')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Settlement.countDocuments(filter),
  ]);

  return {
    pagination: buildPaginationMeta(total, page, limit),
    data: items,
  };
}

/**
 * Dealer-initiated explicit bank settlement request. NEVER runs automatically.
 * Verifies: ownership, verified bank account, 48h UTC holding elapsed,
 * purchase approval === approved, payment provider eligibility === true, no duplicate settlement.
 */
async function requestBankSettlement({ dealerId, orderId, bankAccountId, idempotencyKey }) {
  const { computeSettlementEligibility, serializeOrder } = require('./purchaseOrder.service');

  const order = await PurchaseOrder.findOne({ orderId });
  if (!order) {
    throw new AppError('Purchase order not found', 404, 'ORDER_NOT_FOUND');
  }
  if (String(order.dealerId) !== String(dealerId)) {
    throw new AppError('Not authorised to withdraw another dealer order', 403, 'FORBIDDEN');
  }

  const existingSettlement = await Settlement.findOne({ orderId: order.orderId }).lean();
  if (existingSettlement) {
    throw new AppError(
      'A settlement request already exists for this order',
      409,
      'DUPLICATE_SETTLEMENT'
    );
  }

  const eligibility = computeSettlementEligibility(order);
  if (!eligibility.eligible) {
    throw new AppError(
      `Order is not eligible for bank settlement: ${eligibility.reasons.join('; ')}`,
      409,
      'NOT_ELIGIBLE_FOR_SETTLEMENT',
      { reasons: eligibility.reasons, state: eligibility.state }
    );
  }

  const bankAccount = await getVerifiedBankAccountForPayout({ userId: dealerId, bankAccountId });
  const now = new Date();
  const settlementId = generateId('STL');
  const settlementTxnId = generateId('WTX');
  const gatewayConfig = paymentGateway.getGatewayConfig();

  return withOptionalTransaction(async (session) => {
    const updatedOrder = await PurchaseOrder.findOneAndUpdate(
      {
        _id: order._id,
        dealerId,
        purchaseApprovalStatus: PURCHASE_APPROVAL_STATUSES.APPROVED,
        dealerSettlementPreference: DEALER_SETTLEMENT_PREFERENCES.UNSELECTED,
      },
      {
        $set: {
          dealerSettlementPreference: DEALER_SETTLEMENT_PREFERENCES.BANK_SETTLEMENT,
          preferenceSelectedAt: now,
          settlementEligibility: 'settlement_requested',
          reservationStatus: RESERVATION_STATUSES.LOCKED,
        },
      },
      withSession({ new: true }, session)
    );

    if (!updatedOrder) {
      throw new AppError(
        'Order already has a settlement preference or is no longer eligible',
        409,
        'SETTLEMENT_CONFLICT'
      );
    }

    const settlement = await Settlement.create(
      [
        {
          settlementId,
          dealerId,
          orderId: updatedOrder.orderId,
          amountInPaise: updatedOrder.amountInPaise,
          spareBucks: paiseToSpareBucksFloor(updatedOrder.amountInPaise),
          settlementMethod: SETTLEMENT_METHODS.BANK_TRANSFER,
          bankAccountId: bankAccount._id,
          status: SETTLEMENT_STATUSES.PENDING,
          eligibleAt: updatedOrder.holdingEndTime || now,
          provider: gatewayConfig.provider,
          isSandbox: gatewayConfig.isSandbox,
          idempotencyKey,
          note: gatewayConfig.isSandbox
            ? 'Sandbox mode: settlement queued for test submission (no real bank transfer).'
            : 'Queued for licensed payment provider settlement.',
        },
      ],
      withSession({}, session)
    ).then((docs) => docs[0]);

    // Move dealer pending -> reserved while payout is in flight (prevents double withdrawal / spending)
    await postDoubleEntry({
      transactionId: settlementTxnId,
      referenceType: LEDGER_REFERENCE_TYPES.SETTLEMENT,
      referenceId: settlementId,
      session,
      entries: [
        {
          userId: dealerId,
          accountType: LEDGER_ACCOUNT_TYPES.WALLET_PENDING,
          debit: updatedOrder.amountInPaise,
          credit: 0,
          note: `Lock dealer funds for bank settlement ${settlementId}`,
        },
        {
          userId: dealerId,
          accountType: LEDGER_ACCOUNT_TYPES.WALLET_RESERVED,
          debit: 0,
          credit: updatedOrder.amountInPaise,
          note: `Reserved pending bank payout ${settlementId}`,
        },
      ],
    });

    await WalletTransaction.create(
      [
        {
          transactionId: settlementTxnId,
          userId: dealerId,
          orderId: updatedOrder.orderId,
          amountInPaise: updatedOrder.amountInPaise,
          spareBucks: paiseToSpareBucksFloor(updatedOrder.amountInPaise),
          transactionType: WALLET_TXN_TYPES.BANK_SETTLEMENT,
          direction: TXN_DIRECTIONS.DEBIT,
          status: WALLET_TXN_STATUSES.PENDING,
          provider: gatewayConfig.provider,
          isSandbox: gatewayConfig.isSandbox,
          idempotencyKey,
          description: `Bank settlement requested for order ${updatedOrder.orderId} -> ${bankAccount.maskedAccountNumber}`,
        },
      ],
      withSession({}, session)
    );

    await enqueueJob({
      type: JOB_TYPES.SETTLEMENT_PROCESS,
      idempotencyKey: `settlement:${settlementId}`,
      payload: { settlementId },
      nextRunAt: now,
      session,
    });

    await createNotification({
      userId: dealerId,
      type: NOTIFICATION_TYPES.WALLET_SETTLEMENT,
      title: 'Bank Settlement Requested',
      message: `Settlement ${settlementId} for order ${updatedOrder.orderId} has been queued to ${bankAccount.bankName} (${bankAccount.maskedAccountNumber}).`,
      link: '/supplier/transactions',
    });

    return {
      settlement: settlement.toJSON(),
      order: serializeOrder(updatedOrder, now),
    };
  });
}

/**
 * Executes a queued settlement job against the configured payment provider.
 * In sandbox mode, marks `test_submitted` (NEVER fabricates a real completed bank payout).
 */
async function processSettlementById(settlementId) {
  const settlement = await Settlement.findOne({ settlementId }).populate(
    'bankAccountId',
    'bankName accountLast4 maskedAccountNumber verificationStatus'
  );
  if (!settlement) {
    throw new AppError(`Settlement ${settlementId} not found`, 404, 'SETTLEMENT_NOT_FOUND');
  }
  if (
    [SETTLEMENT_STATUSES.COMPLETED, SETTLEMENT_STATUSES.TEST_SUBMITTED].includes(settlement.status)
  ) {
    return { skipped: true, reason: `Already in '${settlement.status}'`, settlement };
  }

  const order = await PurchaseOrder.findOne({ orderId: settlement.orderId });
  if (!order) {
    throw new AppError(`Order ${settlement.orderId} not found for settlement`, 404, 'ORDER_NOT_FOUND');
  }

  // Final server-side defense-in-depth gate before invoking provider
  if (order.purchaseApprovalStatus !== PURCHASE_APPROVAL_STATUSES.APPROVED) {
    settlement.status = SETTLEMENT_STATUSES.FAILED;
    settlement.failureReason = 'Order is not approved; settlement blocked.';
    await settlement.save();
    return { blocked: true, settlement };
  }
  if (!order.holdingEndTime || Date.now() < new Date(order.holdingEndTime).getTime()) {
    throw new AppError('48-hour holding period has not elapsed yet', 409, 'HOLDING_ACTIVE');
  }

  const gatewayRes = await paymentGateway.initiateDelayedSettlement({
    settlementId: settlement.settlementId,
    orderId: settlement.orderId,
    amountInPaise: settlement.amountInPaise,
    gatewayPaymentId: order.gatewayPaymentId,
    bankAccount: settlement.bankAccountId,
  });

  settlement.provider = gatewayRes.provider;
  settlement.isSandbox = gatewayRes.isSandbox;
  settlement.gatewayReference = gatewayRes.gatewayReference;
  settlement.status =
    gatewayRes.status === 'test_submitted'
      ? SETTLEMENT_STATUSES.TEST_SUBMITTED
      : SETTLEMENT_STATUSES.PROCESSING;
  if (gatewayRes.notice) settlement.note = gatewayRes.notice;
  await settlement.save();

  await WalletTransaction.updateOne(
    { orderId: order.orderId, transactionType: WALLET_TXN_TYPES.BANK_SETTLEMENT },
    { $set: { gatewayReference: gatewayRes.gatewayReference } }
  );

  return { submitted: true, isSandbox: gatewayRes.isSandbox, settlement };
}

async function completeSettlementFromWebhook({ gatewayReference, completedAt = new Date() }) {
  return withOptionalTransaction(async (session) => {
    const settlement = await Settlement.findOne({ gatewayReference }, null, withSession({}, session));
    if (!settlement) {
      throw new AppError('Settlement not found for gatewayReference', 404, 'SETTLEMENT_NOT_FOUND');
    }
    if (settlement.status === SETTLEMENT_STATUSES.COMPLETED) {
      return { duplicate: true, settlement };
    }

    const updated = await Settlement.findOneAndUpdate(
      { _id: settlement._id, status: { $ne: SETTLEMENT_STATUSES.COMPLETED } },
      { $set: { status: SETTLEMENT_STATUSES.COMPLETED, completedAt } },
      withSession({ new: true }, session)
    );
    if (!updated) return { duplicate: true, settlement };

    await postDoubleEntry({
      transactionId: generateId('WTX'),
      referenceType: LEDGER_REFERENCE_TYPES.SETTLEMENT,
      referenceId: updated.settlementId,
      session,
      entries: [
        {
          userId: updated.dealerId,
          accountType: LEDGER_ACCOUNT_TYPES.WALLET_RESERVED,
          debit: updated.amountInPaise,
          credit: 0,
          note: `Bank settlement completed ${updated.settlementId}`,
        },
        {
          userId: updated.dealerId,
          accountType: LEDGER_ACCOUNT_TYPES.BANK_SETTLEMENT_CLEARING,
          debit: 0,
          credit: updated.amountInPaise,
          note: `Disbursed via payment provider (${updated.gatewayReference})`,
        },
      ],
    });

    await PurchaseOrder.updateOne(
      { orderId: updated.orderId },
      {
        $set: {
          reservationStatus: RESERVATION_STATUSES.SETTLED,
          settlementEligibility: 'settled',
          paymentStatus: 'completed',
        },
      },
      withSession({}, session)
    );

    await WalletTransaction.updateOne(
      { orderId: updated.orderId, transactionType: WALLET_TXN_TYPES.BANK_SETTLEMENT },
      { $set: { status: WALLET_TXN_STATUSES.COMPLETED } },
      withSession({}, session)
    );

    return { duplicate: false, settlement: updated };
  });
}

async function failSettlementFromWebhook({ gatewayReference, reason }) {
  return withOptionalTransaction(async (session) => {
    const settlement = await Settlement.findOne({ gatewayReference }, null, withSession({}, session));
    if (!settlement) return { updated: false };
    if (settlement.status === SETTLEMENT_STATUSES.COMPLETED) return { updated: false };

    settlement.status = SETTLEMENT_STATUSES.FAILED;
    settlement.failureReason = reason || 'Gateway payout failed';
    await settlement.save(withSession({}, session));

    return { updated: true, settlement };
  });
}

module.exports = {
  listDealerSettlements,
  requestBankSettlement,
  processSettlementById,
  completeSettlementFromWebhook,
  failSettlementFromWebhook,
};
