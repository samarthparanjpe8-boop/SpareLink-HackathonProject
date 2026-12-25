const crypto = require('crypto');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const SupplierProfile = require('../models/SupplierProfile');
const SparePart = require('../models/SparePart');
const Wallet = require('../sparebucks/models/Wallet');
const WalletTransaction = require('../sparebucks/models/WalletTransaction');
const PurchaseOrder = require('../sparebucks/models/PurchaseOrder');
const Settlement = require('../sparebucks/models/Settlement');
const BankAccount = require('../sparebucks/models/BankAccount');
const WalletLedger = require('../sparebucks/models/WalletLedger');
const SpareBucksJob = require('../sparebucks/models/SpareBucksJob');
const {
  HOLDING_PERIOD_MS,
  WALLET_TXN_TYPES,
  TXN_DIRECTIONS,
  WALLET_TXN_STATUSES,
  PURCHASE_APPROVAL_STATUSES,
  PAYMENT_STATUSES,
  DEALER_SETTLEMENT_PREFERENCES,
  RESERVATION_STATUSES,
  BANK_VERIFICATION_STATUSES,
  LEDGER_ACCOUNT_TYPES,
  LEDGER_REFERENCE_TYPES,
  GATEWAY_PROVIDERS,
} = require('../sparebucks/constants');
const { encryptSensitiveField, maskAccountNumber, maskIfsc } = require('../sparebucks/crypto');
const { parseInrPriceToPaise, paiseToFloorSB } = (() => {
  const m = require('../sparebucks/money');
  return { parseInrPriceToPaise: m.parseInrPriceToPaise, paiseToFloorSB: m.paiseToSpareBucksFloor };
})();
const {
  ensureWallet,
  postDoubleEntry,
  reconcileUserWallet,
  reconcileGlobalLedger,
} = require('../sparebucks/services/ledger.service');

const FACTORY_TOPUP_SB = 50000;   // ₹50,000 = 50,000 SB per factory
const SUPPLIER_TOPUP_SB = 25000;  // ₹25,000 = 25,000 SB per supplier

function sha256(str) {
  return crypto.createHash('sha256').update(String(str)).digest('hex');
}

async function seedTopUpForUser(user, spareBucks, tag) {
  const txnId = `WTX-SEED-${tag}`;
  const existing = await WalletTransaction.findOne({ transactionId: txnId }).lean();
  if (existing) return { skipped: true, txn: existing };

  await ensureWallet(user._id);
  const amountInPaise = spareBucks * 100;
  const createdAt = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000);

  await postDoubleEntry({
    transactionId: txnId,
    referenceType: LEDGER_REFERENCE_TYPES.TOP_UP,
    referenceId: txnId,
    entries: [
      {
        userId: user._id,
        accountType: LEDGER_ACCOUNT_TYPES.GATEWAY_CLEARING,
        debit: amountInPaise,
        credit: 0,
        note: `Seeded sandbox top-up (${spareBucks} SB)`,
      },
      {
        userId: user._id,
        accountType: LEDGER_ACCOUNT_TYPES.WALLET_AVAILABLE,
        debit: 0,
        credit: amountInPaise,
        note: `Credited ${spareBucks} SpareBucks for local testing`,
      },
    ],
  });

  const txn = await WalletTransaction.create({
    transactionId: txnId,
    userId: user._id,
    amountInPaise,
    spareBucks,
    transactionType: WALLET_TXN_TYPES.TOP_UP,
    direction: TXN_DIRECTIONS.CREDIT,
    status: WALLET_TXN_STATUSES.COMPLETED,
    provider: GATEWAY_PROVIDERS.SANDBOX,
    isSandbox: true,
    gatewayReference: `SBX-SEED-PAY-${tag}`,
    description: `Initial SpareBucks balance (${spareBucks.toLocaleString('en-IN')} SB)`,
    metadata: { seeded: true, confirmedAt: createdAt.toISOString() },
    createdAt,
    updatedAt: createdAt,
  });

  return { skipped: false, txn };
}

async function seedVerifiedBankForSupplier(user, idx) {
  const rawAcct = `400100200${String(100 + idx).padStart(3, '0')}`;
  const rawIfsc = `HDFC000${String(1100 + idx).padStart(4, '0')}`;
  const acctHash = sha256(rawAcct);

  const existing = await BankAccount.findOne({ userId: user._id, accountNumberHash: acctHash, isActive: true }).lean();
  if (existing) return existing;

  return BankAccount.create({
    userId: user._id,
    accountHolderName: user.name,
    encryptedAccountNumber: encryptSensitiveField(rawAcct),
    encryptedIFSC: encryptSensitiveField(rawIfsc),
    accountNumberHash: acctHash,
    accountLast4: rawAcct.slice(-4),
    maskedAccountNumber: maskAccountNumber(rawAcct),
    maskedIFSC: maskIfsc(rawIfsc),
    bankName: 'HDFC Bank (Sandbox Test)',
    verificationStatus: BANK_VERIFICATION_STATUSES.VERIFIED,
    verificationReference: `SBX-BAV-SEED-${idx + 1}`,
    verifiedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
    isSandboxVerification: true,
    isDefault: true,
    isActive: true,
  });
}

async function seedOrderCycle({ orderId, buyer, dealer, part, state, idx }) {
  const existing = await PurchaseOrder.findOne({ orderId }).lean();
  if (existing) return { skipped: true };

  const unitPriceInPaise = parseInrPriceToPaise(part.price);
  const wholeRupeePaise = Math.max(100, unitPriceInPaise - (unitPriceInPaise % 100));
  const amountInPaise = wholeRupeePaise;
  const spareBucksAmount = paiseToFloorSB(amountInPaise);

  const buyerTxnId = `WTX-SEED-BUY-${idx}`;
  const dealerTxnId = `WTX-SEED-DLR-${idx}`;
  const now = Date.now();

  const holdingStartTime =
    state === 'eligible'
      ? new Date(now - 72 * 60 * 60 * 1000)
      : new Date(now - 6 * 60 * 60 * 1000);
  const holdingEndTime = new Date(holdingStartTime.getTime() + HOLDING_PERIOD_MS);

  await postDoubleEntry({
    transactionId: buyerTxnId,
    referenceType: LEDGER_REFERENCE_TYPES.PURCHASE_ORDER,
    referenceId: orderId,
    entries: [
      {
        userId: buyer._id,
        accountType: LEDGER_ACCOUNT_TYPES.WALLET_AVAILABLE,
        debit: amountInPaise,
        credit: 0,
        note: `Buyer paid ${spareBucksAmount} SB for ${orderId}`,
      },
      {
        userId: dealer._id,
        accountType: LEDGER_ACCOUNT_TYPES.WALLET_PENDING,
        debit: 0,
        credit: amountInPaise,
        note: `Dealer receipt on ${orderId} (${state})`,
      },
    ],
  });

  await PurchaseOrder.create({
    orderId,
    buyerId: buyer._id,
    dealerId: dealer._id,
    productId: part._id,
    quantity: 1,
    unitPriceInPaise: amountInPaise,
    amountInPaise,
    spareBucksAmount,
    walletPaidInPaise: amountInPaise,
    gatewayAmountInPaise: 0,
    purchaseApprovalStatus:
      state === 'eligible'
        ? PURCHASE_APPROVAL_STATUSES.APPROVED
        : PURCHASE_APPROVAL_STATUSES.PENDING,
    approvedBy: state === 'eligible' ? buyer._id : undefined,
    approvedAt: state === 'eligible' ? new Date(now - 30 * 60 * 60 * 1000) : undefined,
    approvalNote: state === 'eligible' ? 'Seeded approved purchase order (ready for dealer selection)' : undefined,
    paymentStatus: PAYMENT_STATUSES.CAPTURED,
    dealerSettlementPreference: DEALER_SETTLEMENT_PREFERENCES.UNSELECTED,
    holdingStartTime,
    holdingEndTime,
    gatewaySettlementEligible: true,
    settlementEligibility: state === 'eligible' ? 'eligible' : 'holding',
    reservationStatus: RESERVATION_STATUSES.HELD,
    provider: GATEWAY_PROVIDERS.SANDBOX,
    isSandbox: true,
    buyerTransactionId: buyerTxnId,
    dealerTransactionId: dealerTxnId,
  });

  await WalletTransaction.insertMany([
    {
      transactionId: buyerTxnId,
      userId: buyer._id,
      counterpartyUserId: dealer._id,
      orderId,
      amountInPaise,
      spareBucks: spareBucksAmount,
      transactionType: WALLET_TXN_TYPES.MARKETPLACE_PAYMENT,
      direction: TXN_DIRECTIONS.DEBIT,
      status: WALLET_TXN_STATUSES.COMPLETED,
      provider: GATEWAY_PROVIDERS.SANDBOX,
      isSandbox: true,
      description: `Order ${orderId} — ${part.name}`,
      createdAt: holdingStartTime,
      updatedAt: holdingStartTime,
    },
    {
      transactionId: dealerTxnId,
      userId: dealer._id,
      counterpartyUserId: buyer._id,
      orderId,
      amountInPaise,
      spareBucks: spareBucksAmount,
      transactionType: WALLET_TXN_TYPES.DEALER_RECEIPT,
      direction: TXN_DIRECTIONS.CREDIT,
      status: WALLET_TXN_STATUSES.HELD,
      provider: GATEWAY_PROVIDERS.SANDBOX,
      isSandbox: true,
      description:
        state === 'eligible'
          ? `Order ${orderId} — eligible for Marketplace or Bank Settlement`
          : `Order ${orderId} — 48h hold active`,
      createdAt: holdingStartTime,
      updatedAt: holdingStartTime,
    },
  ]);

  return { skipped: false };
}

async function seedSpareBucks() {
  const [factories, suppliers] = await Promise.all([
    User.find({ role: 'factory', isActive: true }).sort({ email: 1 }).lean(),
    User.find({ role: 'supplier', isActive: true }).sort({ email: 1 }).lean(),
  ]);

  let topUpsCreated = 0;
  let banksCreated = 0;
  let ordersCreated = 0;

  for (let i = 0; i < factories.length; i += 1) {
    const f = factories[i];
    const tag = `F${String(i + 1).padStart(2, '0')}`;
    const res = await seedTopUpForUser(f, FACTORY_TOPUP_SB, tag);
    if (!res.skipped) topUpsCreated += 1;
  }

  for (let i = 0; i < suppliers.length; i += 1) {
    const s = suppliers[i];
    const tag = `S${String(i + 1).padStart(2, '0')}`;
    const res = await seedTopUpForUser(s, SUPPLIER_TOPUP_SB, tag);
    if (!res.skipped) topUpsCreated += 1;

    const bank = await seedVerifiedBankForSupplier(s, i);
    if (bank) banksCreated += 1;

    // Give each supplier 1 eligible order (past 48h + approved) AND 1 holding order (live countdown)
    const supplierProfile = await SupplierProfile.findOne({ userId: s._id }).lean();
    const part = supplierProfile
      ? await SparePart.findOne({ supplierId: supplierProfile._id, isActive: true }).sort({ price: 1 }).lean()
      : null;

    if (part && factories.length > 0) {
      const buyer = factories[i % factories.length];
      const eligibleOrder = await seedOrderCycle({
        orderId: `ORD-SEED-ELIG-${String(i + 1).padStart(2, '0')}`,
        buyer,
        dealer: s,
        part,
        state: 'eligible',
        idx: `E${String(i + 1).padStart(2, '0')}`,
      });
      if (!eligibleOrder.skipped) ordersCreated += 1;

      const holdingBuyer = factories[(i + 1) % factories.length];
      const holdingOrder = await seedOrderCycle({
        orderId: `ORD-SEED-HOLD-${String(i + 1).padStart(2, '0')}`,
        buyer: holdingBuyer,
        dealer: s,
        part,
        state: 'holding',
        idx: `H${String(i + 1).padStart(2, '0')}`,
      });
      if (!holdingOrder.skipped) ordersCreated += 1;
    }
  }

  // Reconcile EVERY seeded user wallet and the global ledger
  const allUsers = [...factories, ...suppliers];
  let unbalancedUsers = 0;
  for (const u of allUsers) {
    const check = await reconcileUserWallet(u._id);
    if (!check.balanced) unbalancedUsers += 1;
  }
  const globalCheck = await reconcileGlobalLedger();

  return {
    factoriesSeeded: factories.length,
    suppliersSeeded: suppliers.length,
    topUpsCreated,
    banksEnsured: banksCreated,
    ordersCreated,
    unbalancedUsers,
    globalLedger: globalCheck,
  };
}

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      await Promise.all([
        Wallet.init(),
        WalletTransaction.init(),
        PurchaseOrder.init(),
        Settlement.init(),
        BankAccount.init(),
        WalletLedger.init(),
        SpareBucksJob.init(),
      ]);
      const summary = await seedSpareBucks();
      console.log('[SpareBucks Seed] Completed:', JSON.stringify(summary, null, 2));
      await disconnectDB();
      process.exit(summary.globalLedger.balanced && summary.unbalancedUsers === 0 ? 0 : 1);
    } catch (err) {
      console.error('[SpareBucks Seed] Failed:', err.message);
      await disconnectDB().catch(() => {});
      process.exit(1);
    }
  })();
}

module.exports = { seedSpareBucks };
