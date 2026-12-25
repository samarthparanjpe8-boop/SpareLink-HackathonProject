const AppError = require('../../utils/AppError');
const { parsePagination, buildPaginationMeta } = require('../../utils/pagination');
const Wallet = require('../models/Wallet');
const WalletTransaction = require('../models/WalletTransaction');
const {
  WALLET_TXN_TYPES,
  TXN_DIRECTIONS,
  WALLET_TXN_STATUSES,
  LEDGER_ACCOUNT_TYPES,
  LEDGER_REFERENCE_TYPES,
  REGULATORY_NOTICE,
} = require('../constants');
const {
  assertWholeRupeePaise,
  spareBucksToPaise,
  paiseToSpareBucksFloor,
  formatPaiseAsInrString,
  computeMinSecurityDepositPaise,
  computeMinSecurityDepositWholeRupeePaise,
} = require('../money');
const { generateId } = require('../crypto');
const { withOptionalTransaction, withSession } = require('../txHelper');
const { ensureWallet, postDoubleEntry, reconcileUserWallet } = require('./ledger.service');
const paymentGateway = require('./paymentGateway.service');

function serializeWallet(wallet) {
  return {
    id: String(wallet._id),
    userId: String(wallet.userId),
    currency: wallet.currency,
    status: wallet.status,
    availableBalance: wallet.availableBalance,
    pendingBalance: wallet.pendingBalance,
    reservedBalance: wallet.reservedBalance,
    availableSpareBucks: paiseToSpareBucksFloor(wallet.availableBalance),
    pendingSpareBucks: paiseToSpareBucksFloor(wallet.pendingBalance),
    reservedSpareBucks: paiseToSpareBucksFloor(wallet.reservedBalance),
    availableInr: formatPaiseAsInrString(wallet.availableBalance),
    pendingInr: formatPaiseAsInrString(wallet.pendingBalance),
    reservedInr: formatPaiseAsInrString(wallet.reservedBalance),
    conversionRule: '1 SpareBuck = 1 INR (100 paise)',
    regulatoryNotice: REGULATORY_NOTICE,
    updatedAt: wallet.updatedAt,
  };
}

async function getWallet(userId) {
  const wallet = await ensureWallet(userId);
  return serializeWallet(wallet);
}

async function getWalletSummary(userId) {
  const wallet = await ensureWallet(userId);
  const [countsByStatus, reconciliation] = await Promise.all([
    WalletTransaction.aggregate([
      { $match: { userId: wallet.userId } },
      {
        $group: {
          _id: { type: '$transactionType', status: '$status' },
          count: { $sum: 1 },
          totalPaise: { $sum: '$amountInPaise' },
        },
      },
    ]),
    reconcileUserWallet(userId),
  ]);

  const gatewayConfig = paymentGateway.getGatewayConfig();

  return {
    wallet: serializeWallet(wallet),
    gatewayMode: gatewayConfig.isSandbox ? 'sandbox' : 'live',
    reconciliation: {
      balanced: reconciliation.balanced,
      discrepancies: reconciliation.discrepancies,
    },
    breakdown: countsByStatus.map((row) => ({
      transactionType: row._id.type,
      status: row._id.status,
      count: row.count,
      totalInPaise: row.totalPaise,
      totalInr: formatPaiseAsInrString(row.totalPaise),
    })),
  };
}

async function listWalletTransactions(userId, query = {}) {
  const { page, limit, skip } = parsePagination(query, 20, 100);
  const filter = { userId };
  if (query.type) filter.transactionType = query.type;
  if (query.status) filter.status = query.status;
  if (query.orderId) filter.orderId = query.orderId;

  const [items, total] = await Promise.all([
    WalletTransaction.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    WalletTransaction.countDocuments(filter),
  ]);

  return {
    pagination: buildPaginationMeta(total, page, limit),
    data: items,
  };
}

/**
 * Initiates a wallet top-up with the configured payment gateway.
 * NEVER credits the wallet balance until verified server-side webhook confirms payment!
 */
async function initiateAddFunds({ userId, userRole, amountInPaise, spareBucks, orderAmountInPaise, idempotencyKey }) {
  const resolvedPaise =
    amountInPaise !== undefined
      ? assertWholeRupeePaise(amountInPaise, 'amountInPaise')
      : spareBucksToPaise(spareBucks);

  if (orderAmountInPaise !== undefined && userRole === 'factory') {
    const minDepositPaise = computeMinSecurityDepositWholeRupeePaise(orderAmountInPaise);
    if (resolvedPaise < minDepositPaise) {
      throw new AppError(
        `Factory wallet deposit must be at least 50% of the order amount (minimum ₹${formatPaiseAsInrString(minDepositPaise)} / ${paiseToSpareBucksFloor(minDepositPaise)} SB).`,
        400,
        'SECURITY_DEPOSIT_MINIMUM_REQUIRED',
        {
          orderAmountInPaise,
          requiredMinDepositPaise: minDepositPaise,
          requiredMinDepositSB: paiseToSpareBucksFloor(minDepositPaise),
        }
      );
    }
  }

  const resolvedSb = resolvedPaise / 100;
  await ensureWallet(userId);

  const transactionId = generateId('WTX');
  const gatewayOrder = await paymentGateway.initiatePayment({
    orderId: transactionId,
    amountInPaise: resolvedPaise,
    currency: 'INR',
    notes: { purpose: 'sparebucks_top_up', userId: String(userId) },
  });

  const txn = await WalletTransaction.create({
    transactionId,
    userId,
    amountInPaise: resolvedPaise,
    spareBucks: resolvedSb,
    transactionType: WALLET_TXN_TYPES.TOP_UP,
    direction: TXN_DIRECTIONS.CREDIT,
    status: WALLET_TXN_STATUSES.INITIATED,
    provider: gatewayOrder.provider,
    isSandbox: gatewayOrder.isSandbox,
    gatewayReference: gatewayOrder.gatewayOrderId,
    idempotencyKey,
    description: `Wallet top-up initiation (${resolvedSb} SpareBucks)`,
    metadata: {
      gatewayOrderId: gatewayOrder.gatewayOrderId,
      awaitingWebhook: true,
    },
  });

  return {
    transaction: txn.toJSON(),
    paymentSession: gatewayOrder,
    note: 'Balance will be credited strictly after verified server-side payment gateway confirmation.',
  };
}

/**
 * Confirms a top-up transaction strictly from a verified webhook event.
 * Idempotent: if already completed, returns without double-crediting.
 */
async function confirmTopUpFromWebhook({ gatewayOrderId, gatewayPaymentId, amountInPaise }) {
  return withOptionalTransaction(async (session) => {
    const existing = await WalletTransaction.findOne(
      {
        transactionType: WALLET_TXN_TYPES.TOP_UP,
        $or: [{ gatewayReference: gatewayOrderId }, { 'metadata.gatewayOrderId': gatewayOrderId }],
      },
      null,
      withSession({}, session)
    );

    if (!existing) {
      throw new AppError('Top-up transaction not found for gatewayOrderId', 404, 'TXN_NOT_FOUND');
    }

    if (existing.status === WALLET_TXN_STATUSES.COMPLETED) {
      return { duplicate: true, transaction: existing };
    }

    if (amountInPaise !== undefined && amountInPaise !== existing.amountInPaise) {
      throw new AppError(
        `Top-up amount mismatch: expected ${existing.amountInPaise} paise, got ${amountInPaise}`,
        400,
        'AMOUNT_MISMATCH'
      );
    }

    const updated = await WalletTransaction.findOneAndUpdate(
      {
        _id: existing._id,
        status: { $in: [WALLET_TXN_STATUSES.INITIATED, WALLET_TXN_STATUSES.PENDING] },
      },
      {
        $set: {
          status: WALLET_TXN_STATUSES.COMPLETED,
          gatewayReference: gatewayPaymentId || existing.gatewayReference,
          'metadata.gatewayPaymentId': gatewayPaymentId,
          'metadata.confirmedAt': new Date().toISOString(),
        },
      },
      withSession({ new: true }, session)
    );

    if (!updated) {
      const reloaded = await WalletTransaction.findById(existing._id, null, withSession({}, session));
      return { duplicate: true, transaction: reloaded };
    }

    await postDoubleEntry({
      transactionId: updated.transactionId,
      referenceType: LEDGER_REFERENCE_TYPES.TOP_UP,
      referenceId: updated.transactionId,
      session,
      entries: [
        {
          userId: updated.userId,
          accountType: LEDGER_ACCOUNT_TYPES.GATEWAY_CLEARING,
          debit: updated.amountInPaise,
          credit: 0,
          note: 'Top-up funds received by payment gateway',
        },
        {
          userId: updated.userId,
          accountType: LEDGER_ACCOUNT_TYPES.WALLET_AVAILABLE,
          debit: 0,
          credit: updated.amountInPaise,
          note: `Credited ${updated.spareBucks} SpareBucks after gateway confirmation`,
        },
      ],
    });

    return { duplicate: false, transaction: updated };
  });
}

async function failTopUpFromWebhook({ gatewayOrderId, reason }) {
  const updated = await WalletTransaction.findOneAndUpdate(
    {
      transactionType: WALLET_TXN_TYPES.TOP_UP,
      'metadata.gatewayOrderId': gatewayOrderId,
      status: { $in: [WALLET_TXN_STATUSES.INITIATED, WALLET_TXN_STATUSES.PENDING] },
    },
    {
      $set: {
        status: WALLET_TXN_STATUSES.FAILED,
        'metadata.failureReason': reason || 'Payment failed at gateway',
      },
    },
    { new: true }
  );
  return { updated: Boolean(updated), transaction: updated };
}

module.exports = {
  serializeWallet,
  getWallet,
  getWalletSummary,
  listWalletTransactions,
  initiateAddFunds,
  confirmTopUpFromWebhook,
  failTopUpFromWebhook,
};
