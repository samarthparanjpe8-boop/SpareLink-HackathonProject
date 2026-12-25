const mongoose = require('mongoose');
const AppError = require('../../utils/AppError');
const Wallet = require('../models/Wallet');
const WalletLedger = require('../models/WalletLedger');
const { LEDGER_ACCOUNT_TYPES, WALLET_STATUSES } = require('../constants');
const { assertNonNegativeIntegerPaise, safeAddPaise } = require('../money');
const { generateId } = require('../crypto');
const { withSession } = require('../txHelper');

const WALLET_BUCKET_MAP = Object.freeze({
  [LEDGER_ACCOUNT_TYPES.WALLET_AVAILABLE]: 'availableBalance',
  [LEDGER_ACCOUNT_TYPES.WALLET_PENDING]: 'pendingBalance',
  [LEDGER_ACCOUNT_TYPES.WALLET_RESERVED]: 'reservedBalance',
});

async function ensureWallet(userId, session = null) {
  const options = withSession({ upsert: true, new: true, setDefaultsOnInsert: true }, session);
  const wallet = await Wallet.findOneAndUpdate(
    { userId },
    { $setOnInsert: { userId, currency: 'INR', status: WALLET_STATUSES.ACTIVE } },
    options
  );
  return wallet;
}

/**
 * Posts a strictly balanced double-entry ledger batch (SUM(debit) === SUM(credit))
 * and applies corresponding atomic wallet bucket deltas guarded against negative balances.
 */
async function postDoubleEntry({ transactionId, referenceType, referenceId, entries, session = null }) {
  if (!Array.isArray(entries) || entries.length < 2) {
    throw new AppError('Double-entry ledger batch requires at least 2 entries', 500, 'LEDGER_INVALID_BATCH');
  }

  let totalDebit = 0;
  let totalCredit = 0;
  const walletDeltas = new Map();

  for (const entry of entries) {
    const debit = assertNonNegativeIntegerPaise(entry.debit || 0, 'debit');
    const credit = assertNonNegativeIntegerPaise(entry.credit || 0, 'credit');
    if ((debit > 0) === (credit > 0)) {
      throw new AppError(
        'Each ledger entry must have exactly one positive side (debit XOR credit)',
        500,
        'LEDGER_INVALID_ENTRY'
      );
    }
    totalDebit = safeAddPaise(totalDebit, debit);
    totalCredit = safeAddPaise(totalCredit, credit);

    const bucketField = WALLET_BUCKET_MAP[entry.accountType];
    if (bucketField) {
      const uid = String(entry.userId);
      const bucketKey = `${uid}:${bucketField}`;
      const current = walletDeltas.get(bucketKey) || { userId: entry.userId, field: bucketField, delta: 0 };
      current.delta += credit - debit;
      walletDeltas.set(bucketKey, current);
    }
  }

  if (totalDebit !== totalCredit) {
    throw new AppError(
      `Unbalanced double-entry ledger batch: debits (${totalDebit}) !== credits (${totalCredit})`,
      500,
      'LEDGER_UNBALANCED'
    );
  }

  // Apply atomic guarded wallet balance updates first (track rollbacks for standalone MongoDB)
  const appliedDeltas = [];
  try {
    for (const item of walletDeltas.values()) {
      if (item.delta === 0) continue;
      await ensureWallet(item.userId, session);

      const filter = {
        userId: item.userId,
        status: WALLET_STATUSES.ACTIVE,
      };
      if (item.delta < 0) {
        filter[item.field] = { $gte: -item.delta };
      }

      const updated = await Wallet.findOneAndUpdate(
        filter,
        { $inc: { [item.field]: item.delta } },
        withSession({ new: true }, session)
      );

      if (!updated) {
        const walletExists = await Wallet.findOne({ userId: item.userId }, null, withSession({}, session)).lean();
        if (!walletExists || walletExists.status !== WALLET_STATUSES.ACTIVE) {
          throw new AppError('Wallet is frozen or closed', 403, 'WALLET_NOT_ACTIVE');
        }
        throw new AppError(
          `Insufficient ${item.field} for this operation`,
          409,
          'INSUFFICIENT_BALANCE'
        );
      }

      appliedDeltas.push(item);
    }

    const docs = entries.map((entry) => ({
      entryId: generateId('LDG'),
      transactionId,
      userId: entry.userId,
      accountType: entry.accountType,
      debit: entry.debit || 0,
      credit: entry.credit || 0,
      referenceType,
      referenceId,
      note: entry.note,
      createdAt: new Date(),
    }));

    const inserted = await WalletLedger.insertMany(docs, withSession({ ordered: true }, session));
    return inserted;
  } catch (err) {
    // Manual compensating rollback ONLY when running without a real MongoDB transaction session
    if (!session && appliedDeltas.length > 0) {
      for (const item of appliedDeltas.reverse()) {
        await Wallet.updateOne(
          { userId: item.userId },
          { $inc: { [item.field]: -item.delta } }
        ).catch(() => {});
      }
    }
    throw err;
  }
}

/**
 * Reconciles a single user's Wallet document against the immutable WalletLedger.
 * Verifies exact single-paisa parity for available, pending, and reserved buckets.
 */
async function reconcileUserWallet(userId) {
  const uid = new mongoose.Types.ObjectId(userId);
  const wallet = await ensureWallet(uid);

  const aggregates = await WalletLedger.aggregate([
    {
      $match: {
        userId: uid,
        accountType: {
          $in: [
            LEDGER_ACCOUNT_TYPES.WALLET_AVAILABLE,
            LEDGER_ACCOUNT_TYPES.WALLET_PENDING,
            LEDGER_ACCOUNT_TYPES.WALLET_RESERVED,
          ],
        },
      },
    },
    {
      $group: {
        _id: '$accountType',
        totalCredits: { $sum: '$credit' },
        totalDebits: { $sum: '$debit' },
      },
    },
  ]);

  const ledgerByAccount = {
    [LEDGER_ACCOUNT_TYPES.WALLET_AVAILABLE]: 0,
    [LEDGER_ACCOUNT_TYPES.WALLET_PENDING]: 0,
    [LEDGER_ACCOUNT_TYPES.WALLET_RESERVED]: 0,
  };

  for (const row of aggregates) {
    ledgerByAccount[row._id] = row.totalCredits - row.totalDebits;
  }

  const walletBalances = {
    availableBalance: wallet.availableBalance,
    pendingBalance: wallet.pendingBalance,
    reservedBalance: wallet.reservedBalance,
  };

  const ledgerBalances = {
    availableBalance: ledgerByAccount[LEDGER_ACCOUNT_TYPES.WALLET_AVAILABLE],
    pendingBalance: ledgerByAccount[LEDGER_ACCOUNT_TYPES.WALLET_PENDING],
    reservedBalance: ledgerByAccount[LEDGER_ACCOUNT_TYPES.WALLET_RESERVED],
  };

  const balanced =
    walletBalances.availableBalance === ledgerBalances.availableBalance &&
    walletBalances.pendingBalance === ledgerBalances.pendingBalance &&
    walletBalances.reservedBalance === ledgerBalances.reservedBalance;

  return {
    userId: String(userId),
    balanced,
    walletBalances,
    ledgerBalances,
    discrepancies: {
      availableBalance: walletBalances.availableBalance - ledgerBalances.availableBalance,
      pendingBalance: walletBalances.pendingBalance - ledgerBalances.pendingBalance,
      reservedBalance: walletBalances.reservedBalance - ledgerBalances.reservedBalance,
    },
  };
}

/**
 * Checks global double-entry integrity: SUM(all debits) === SUM(all credits).
 */
async function reconcileGlobalLedger() {
  const [totals] = await WalletLedger.aggregate([
    {
      $group: {
        _id: null,
        totalDebits: { $sum: '$debit' },
        totalCredits: { $sum: '$credit' },
        entryCount: { $sum: 1 },
      },
    },
  ]);

  const totalDebits = totals?.totalDebits || 0;
  const totalCredits = totals?.totalCredits || 0;
  return {
    entryCount: totals?.entryCount || 0,
    totalDebits,
    totalCredits,
    balanced: totalDebits === totalCredits,
    difference: totalCredits - totalDebits,
  };
}

module.exports = {
  ensureWallet,
  postDoubleEntry,
  reconcileUserWallet,
  reconcileGlobalLedger,
};
