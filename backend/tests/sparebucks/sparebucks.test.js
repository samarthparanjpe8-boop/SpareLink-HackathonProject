import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { MongoMemoryServer } from 'mongodb-memory-server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'sparebucks_test_jwt_secret_minimum_32_chars_long';
process.env.PAYMENT_GATEWAY_PROVIDER = 'sandbox';
process.env.SPAREBUCKS_WEBHOOK_SECRET = 'sparebucks_test_webhook_secret_12345';
process.env.SPAREBUCKS_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
process.env.SPAREBUCKS_ALLOW_BUYER_SELF_APPROVAL = 'false';
process.env.MONGOMS_DOWNLOAD_DIR = path.resolve(
  __dirname,
  '../../node_modules/.cache/mongodb-memory-server'
);

const require = createRequire(import.meta.url);
const app = require('../../src/app');
const { connectDB, disconnectDB } = require('../../src/config/db');
const User = require('../../src/models/User');
const Industry = require('../../src/models/Industry');
const FactoryProfile = require('../../src/models/FactoryProfile');
const SupplierProfile = require('../../src/models/SupplierProfile');
const SparePart = require('../../src/models/SparePart');
const Notification = require('../../src/models/Notification');
const { signToken } = require('../../src/services/auth.service');
const Wallet = require('../../src/sparebucks/models/Wallet');
const PurchaseOrder = require('../../src/sparebucks/models/PurchaseOrder');
const Settlement = require('../../src/sparebucks/models/Settlement');
const BankAccount = require('../../src/sparebucks/models/BankAccount');
const WalletLedger = require('../../src/sparebucks/models/WalletLedger');
const SpareBucksJob = require('../../src/sparebucks/models/SpareBucksJob');
const { computeHmacSignature } = require('../../src/sparebucks/crypto');
const {
  parseInrPriceToPaise,
  spareBucksToPaise,
  paiseToSpareBucksExact,
  safeMultiplyPaise,
} = require('../../src/sparebucks/money');
const {
  reconcileUserWallet,
  reconcileGlobalLedger,
} = require('../../src/sparebucks/services/ledger.service');
const {
  enqueueJob,
  processDueJobs,
} = require('../../src/sparebucks/services/sparebucksJob.service');
const { computeSettlementEligibility } = require('../../src/sparebucks/services/purchaseOrder.service');
const paymentGateway = require('../../src/sparebucks/services/paymentGateway.service');
const { resetTransactionSupportCache } = require('../../src/sparebucks/txHelper');
const { HOLDING_PERIOD_MS, JOB_TYPES } = require('../../src/sparebucks/constants');

let mongod;
let fixtures;

function signWebhook(body, secret = process.env.SPAREBUCKS_WEBHOOK_SECRET) {
  const raw = JSON.stringify(body);
  return {
    raw,
    signature: computeHmacSignature(raw, secret),
    timestamp: String(Date.now()),
  };
}

async function sendSignedWebhook(payload, { signature, timestamp } = {}) {
  const signed = signWebhook(payload);
  return request(app)
    .post('/api/payments/webhook')
    .set('Content-Type', 'application/json')
    .set('X-Webhook-Signature', signature ?? signed.signature)
    .set('X-Webhook-Timestamp', timestamp ?? signed.timestamp)
    .send(signed.raw);
}

async function seedTestEntities() {
  const hash = await bcrypt.hash('Password123!', 4);
  const industry = await Industry.create({
    name: 'Test Agro',
    slug: 'test-agro',
    description: 'Agro test vertical',
    icon: 'Tractor',
    subcategories: ['Milling'],
    relevantMachinery: ['Rice Huller'],
    componentCategories: ['Bearings'],
  });

  const [buyerUser, dealerUser, dealer2User, adminUser] = await User.create([
    { name: 'Buyer Factory', email: 'buyer@sb.test', phone: '9800000001', passwordHash: hash, role: 'factory' },
    { name: 'Dealer One', email: 'dealer1@sb.test', phone: '9800000002', passwordHash: hash, role: 'supplier' },
    { name: 'Dealer Two', email: 'dealer2@sb.test', phone: '9800000003', passwordHash: hash, role: 'supplier' },
    { name: 'Admin Approver', email: 'admin@sb.test', phone: '0000000000', passwordHash: hash, role: 'admin' },
  ]);

  await FactoryProfile.create({
    userId: buyerUser._id,
    companyName: 'Buyer Plant',
    industries: [industry._id],
    address: 'Plot 1',
    city: 'Pune',
    state: 'Maharashtra',
    pinCode: '411026',
    location: { type: 'Point', coordinates: [73.85, 18.62] },
  });

  const [dealerProfile, dealer2Profile] = await SupplierProfile.create([
    {
      userId: dealerUser._id,
      businessName: 'Dealer One Spares',
      supplierType: 'oem_supplier',
      industriesServed: [industry._id],
      address: 'Unit 1',
      city: 'Pune',
      state: 'Maharashtra',
      pinCode: '411026',
      location: { type: 'Point', coordinates: [73.88, 18.64] },
    },
    {
      userId: dealer2User._id,
      businessName: 'Dealer Two Spares',
      supplierType: 'authorised_dealer',
      industriesServed: [industry._id],
      address: 'Unit 2',
      city: 'Mumbai',
      state: 'Maharashtra',
      pinCode: '400072',
      location: { type: 'Point', coordinates: [72.88, 19.11] },
    },
  ]);

  const [part500, part19950, partDealer2] = await SparePart.create([
    {
      supplierId: dealerProfile._id,
      name: 'Precision Bearing 6205',
      partNumber: 'SB-BRG-500',
      description: 'High-speed bearing for rice huller.',
      industryIds: [industry._id],
      componentCategory: 'Bearings',
      manufacturer: 'SKF',
      price: 500,
      availableQuantity: 20,
      minimumOrderQuantity: 1,
    },
    {
      supplierId: dealerProfile._id,
      name: 'Sanitary O-Ring Seal',
      partNumber: 'SB-SEL-199',
      description: 'Food-grade seal priced with paise.',
      industryIds: [industry._id],
      componentCategory: 'Seals',
      manufacturer: 'SKF',
      price: 199.5,
      availableQuantity: 10,
      minimumOrderQuantity: 1,
    },
    {
      supplierId: dealer2Profile._id,
      name: 'Conveyor Drive Belt',
      partNumber: 'SB-BLT-300',
      description: 'Heavy-duty belt sold by Dealer Two.',
      industryIds: [industry._id],
      componentCategory: 'Belts',
      manufacturer: 'Fenner',
      price: 300,
      availableQuantity: 10,
      minimumOrderQuantity: 1,
    },
  ]);

  return {
    buyerUser,
    dealerUser,
    dealer2User,
    adminUser,
    buyerToken: signToken(buyerUser),
    dealerToken: signToken(dealerUser),
    dealer2Token: signToken(dealer2User),
    adminToken: signToken(adminUser),
    part500,
    part19950,
    partDealer2,
  };
}

async function topUpAndConfirm(token, spareBucks, eventId) {
  const initRes = await request(app)
    .post('/api/wallet/add-funds')
    .set('Authorization', `Bearer ${token}`)
    .send({ spareBucks });
  expect(initRes.status).toBe(201);
  const gatewayOrderId = initRes.body.data.paymentSession.gatewayOrderId;
  const amountInPaise = spareBucks * 100;

  const whRes = await sendSignedWebhook({
    eventId,
    event: 'payment.captured',
    data: {
      purpose: 'sparebucks_top_up',
      gatewayOrderId,
      gatewayPaymentId: `SBX-PAY-${eventId}`,
      amountInPaise,
    },
  });
  expect(whRes.status).toBe(200);
  return initRes.body.data;
}

describe('SpareBucks Wallet System — Full Backend Verification', () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    resetTransactionSupportCache();
    await connectDB(mongod.getUri());
    await mongoose.connection.syncIndexes();
  });

  afterAll(async () => {
    await disconnectDB();
    if (mongod) await mongod.stop();
  });

  beforeEach(async () => {
    const collections = await mongoose.connection.db.collections();
    for (const col of collections) {
      await col.deleteMany({});
    }
    fixtures = await seedTestEntities();
  });

  it('creates wallets lazily and enforces exact integer paise / SB conversion (zero floats)', async () => {
    expect(parseInrPriceToPaise(19.99)).toBe(1999);
    expect(parseInrPriceToPaise('199.5')).toBe(19950);
    expect(spareBucksToPaise(250)).toBe(25000);
    expect(paiseToSpareBucksExact(25000)).toBe(250);
    expect(safeMultiplyPaise(1999, 3)).toBe(5997);
    expect(() => paiseToSpareBucksExact(1999)).toThrow();
    expect(() => parseInrPriceToPaise('12.345')).toThrow();

    const res = await request(app)
      .get('/api/wallet')
      .set('Authorization', `Bearer ${fixtures.buyerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.availableBalance).toBe(0);
    expect(res.body.data.availableSpareBucks).toBe(0);
    expect(res.body.data.currency).toBe('INR');

    const badFloat = await request(app)
      .post('/api/wallet/add-funds')
      .set('Authorization', `Bearer ${fixtures.buyerToken}`)
      .send({ amountInPaise: 1050 });
    expect(badFloat.status).toBe(400);
  });

  it('credits top-ups strictly via verified signed webhook and rejects bad signatures & replays', async () => {
    const initRes = await request(app)
      .post('/api/wallet/add-funds')
      .set('Authorization', `Bearer ${fixtures.buyerToken}`)
      .send({ spareBucks: 1000 });
    expect(initRes.status).toBe(201);
    const { gatewayOrderId } = initRes.body.data.paymentSession;

    // Balance must STILL be 0 before webhook confirmation
    const beforeWh = await request(app)
      .get('/api/wallet')
      .set('Authorization', `Bearer ${fixtures.buyerToken}`);
    expect(beforeWh.body.data.availableBalance).toBe(0);

    // Invalid signature rejected
    const badSig = await sendSignedWebhook(
      {
        eventId: 'evt-bad-1',
        event: 'payment.captured',
        data: { purpose: 'sparebucks_top_up', gatewayOrderId, gatewayPaymentId: 'pay_bad', amountInPaise: 100000 },
      },
      { signature: '0'.repeat(64) }
    );
    expect(badSig.status).toBe(401);

    // Stale replay timestamp rejected
    const staleTs = String(Date.now() - 10 * 60 * 1000);
    const replay = await sendSignedWebhook(
      {
        eventId: 'evt-stale-1',
        event: 'payment.captured',
        data: { purpose: 'sparebucks_top_up', gatewayOrderId, gatewayPaymentId: 'pay_stale', amountInPaise: 100000 },
      },
      { timestamp: staleTs }
    );
    expect(replay.status).toBe(401);

    // Valid signed webhook credits exactly 1000 SB (100000 paise)
    const okWh = await sendSignedWebhook({
      eventId: 'evt-ok-1',
      event: 'payment.captured',
      data: { purpose: 'sparebucks_top_up', gatewayOrderId, gatewayPaymentId: 'pay_ok_1', amountInPaise: 100000 },
    });
    expect(okWh.status).toBe(200);
    expect(okWh.body.data.duplicate).toBe(false);

    // Duplicate webhook is ignored safely with zero double credit
    const dupWh = await sendSignedWebhook({
      eventId: 'evt-ok-1',
      event: 'payment.captured',
      data: { purpose: 'sparebucks_top_up', gatewayOrderId, gatewayPaymentId: 'pay_ok_1', amountInPaise: 100000 },
    });
    expect(dupWh.status).toBe(200);
    expect(dupWh.body.data.duplicate).toBe(true);

    const afterWh = await request(app)
      .get('/api/wallet/summary')
      .set('Authorization', `Bearer ${fixtures.buyerToken}`);
    expect(afterWh.body.data.wallet.availableSpareBucks).toBe(1000);
    expect(afterWh.body.data.reconciliation.balanced).toBe(true);
  });

  it('handles failed payments and releases reserved buyer SB on failed partial-pay orders', async () => {
    await topUpAndConfirm(fixtures.buyerToken, 250, 'evt-topup-partial');

    const orderRes = await request(app)
      .post('/api/wallet/pay')
      .set('Authorization', `Bearer ${fixtures.buyerToken}`)
      .send({
        productId: String(fixtures.part500._id),
        quantity: 1,
        useSpareBucks: true,
        spareBucksToUse: 250,
        allowPartialPayment: true,
      });
    expect(orderRes.status).toBe(201);
    expect(orderRes.body.data.paymentRequired).toBe(true);
    expect(orderRes.body.data.order.securityDepositInPaise).toBe(25000);
    expect(orderRes.body.data.order.minimumSecurityDepositInPaise).toBe(25000);
    const { gatewayOrderId } = orderRes.body.data.paymentSession;

    // 250 SB (50% trust deposit) must be reserved, not available
    const during = await request(app)
      .get('/api/wallet')
      .set('Authorization', `Bearer ${fixtures.buyerToken}`);
    expect(during.body.data.availableBalance).toBe(0);
    expect(during.body.data.reservedBalance).toBe(25000);

    // Gateway failure webhook releases reserved SB back to available
    const failWh = await sendSignedWebhook({
      eventId: 'evt-ord-fail-1',
      event: 'payment.failed',
      data: { gatewayOrderId, reason: 'Card declined' },
    });
    expect(failWh.status).toBe(200);

    const after = await request(app)
      .get('/api/wallet')
      .set('Authorization', `Bearer ${fixtures.buyerToken}`);
    expect(after.body.data.availableBalance).toBe(25000);
    expect(after.body.data.reservedBalance).toBe(0);
    expect((await reconcileUserWallet(fixtures.buyerUser._id)).balanced).toBe(true);
  });

  it('enforces minimum 50% factory security deposit on order payments and order-scoped top-ups', async () => {
    // add-funds with orderAmountInPaise = ₹10,000 requires at least ₹5,000 (5000 SB)
    const lowTopUp = await request(app)
      .post('/api/wallet/add-funds')
      .set('Authorization', `Bearer ${fixtures.buyerToken}`)
      .send({ spareBucks: 4000, orderAmountInPaise: 1000000 });
    expect(lowTopUp.status).toBe(400);
    expect(lowTopUp.body.code).toBe('SECURITY_DEPOSIT_MINIMUM_REQUIRED');

    const okTopUp = await request(app)
      .post('/api/wallet/add-funds')
      .set('Authorization', `Bearer ${fixtures.buyerToken}`)
      .send({ spareBucks: 5000, orderAmountInPaise: 1000000 });
    expect(okTopUp.status).toBe(201);

    // Confirm 200 SB into buyer wallet (40% of ₹500 order — below 50% trust threshold)
    await topUpAndConfirm(fixtures.buyerToken, 200, 'evt-topup-under50');

    const rejectedDeposit = await request(app)
      .post('/api/wallet/pay')
      .set('Authorization', `Bearer ${fixtures.buyerToken}`)
      .send({
        productId: String(fixtures.part500._id),
        quantity: 1,
        useSpareBucks: true,
        spareBucksToUse: 200,
        allowPartialPayment: true,
      });
    expect(rejectedDeposit.status).toBe(400);
    expect(rejectedDeposit.body.code).toBe('SECURITY_DEPOSIT_MINIMUM_REQUIRED');

    // Dealer (supplier) buying parts is not blocked by factory deposit floor
    await topUpAndConfirm(fixtures.dealerToken, 100, 'evt-topup-dealer-partial');
    const dealerPartial = await request(app)
      .post('/api/wallet/pay')
      .set('Authorization', `Bearer ${fixtures.dealerToken}`)
      .send({
        productId: String(fixtures.partDealer2._id),
        quantity: 1,
        useSpareBucks: true,
        spareBucksToUse: 100,
        allowPartialPayment: true,
      });
    expect(dealerPartial.status).toBe(201);
  });

  it('prevents duplicate payment requests via Idempotency-Key and rejects payload mismatch', async () => {
    await topUpAndConfirm(fixtures.buyerToken, 1500, 'evt-topup-idem');

    const payload = { productId: String(fixtures.part500._id), quantity: 1, useSpareBucks: true };
    const first = await request(app)
      .post('/api/wallet/pay')
      .set('Authorization', `Bearer ${fixtures.buyerToken}`)
      .set('Idempotency-Key', 'idem-pay-order-0001')
      .send(payload);
    expect(first.status).toBe(201);

    const replay = await request(app)
      .post('/api/wallet/pay')
      .set('Authorization', `Bearer ${fixtures.buyerToken}`)
      .set('Idempotency-Key', 'idem-pay-order-0001')
      .send(payload);
    expect(replay.status).toBe(201);
    expect(replay.body.idempotentReplay).toBe(true);
    expect(replay.body.data.order.orderId).toBe(first.body.data.order.orderId);

    const mismatch = await request(app)
      .post('/api/wallet/pay')
      .set('Authorization', `Bearer ${fixtures.buyerToken}`)
      .set('Idempotency-Key', 'idem-pay-order-0001')
      .send({ ...payload, quantity: 2 });
    expect(mismatch.status).toBe(409);
    expect(mismatch.body.code).toBe('IDEMPOTENCY_PAYLOAD_MISMATCH');

    expect(await PurchaseOrder.countDocuments()).toBe(1);
  });

  it('rejects insufficient balance and enforces 48h UTC holding + approval + dealer marketplace conversion', async () => {
    await topUpAndConfirm(fixtures.buyerToken, 400, 'evt-topup-low');

    const failPay = await request(app)
      .post('/api/wallet/pay')
      .set('Authorization', `Bearer ${fixtures.buyerToken}`)
      .send({ productId: String(fixtures.part500._id), quantity: 1, useSpareBucks: true });
    expect(failPay.status).toBe(409);
    expect(failPay.body.code).toBe('INSUFFICIENT_BALANCE');

    await topUpAndConfirm(fixtures.buyerToken, 200, 'evt-topup-more'); // Now 600 SB

    const payRes = await request(app)
      .post('/api/wallet/pay')
      .set('Authorization', `Bearer ${fixtures.buyerToken}`)
      .send({ productId: String(fixtures.part500._id), quantity: 1, useSpareBucks: true });
    expect(payRes.status).toBe(201);
    const { orderId, dealerTransactionId, holdingStartTime, holdingEndTime } = payRes.body.data.order;

    // Exact 48-hour UTC holding window check
    expect(new Date(holdingEndTime).getTime() - new Date(holdingStartTime).getTime()).toBe(HOLDING_PERIOD_MS);

    // Dealer cannot select preference before 48h or approval
    const earlyPref = await request(app)
      .post(`/api/dealer/transactions/${dealerTransactionId}/preference`)
      .set('Authorization', `Bearer ${fixtures.dealerToken}`)
      .send({ preference: 'marketplace' });
    expect(earlyPref.status).toBe(409);

    // Buyer CANNOT self-approve
    const selfApprove = await request(app)
      .post(`/api/purchase-approvals/${orderId}/approve`)
      .set('Authorization', `Bearer ${fixtures.buyerToken}`)
      .send({ note: 'Trying to self approve' });
    expect(selfApprove.status).toBe(403);
    expect(selfApprove.body.code).toBe('SELF_APPROVAL_FORBIDDEN');

    // Simulate > 48h elapsed while approval is STILL pending -> MUST stay restricted and escalate
    const pastHold = new Date(Date.now() - HOLDING_PERIOD_MS - 60_000);
    await PurchaseOrder.updateOne({ orderId }, { $set: { holdingStartTime: pastHold, holdingEndTime: new Date(Date.now() - 60_000) } });
    await SpareBucksJob.updateOne({ idempotencyKey: `holding:${orderId}` }, { $set: { nextRunAt: new Date(Date.now() - 1000) } });
    await processDueJobs();

    const escalatedOrder = await PurchaseOrder.findOne({ orderId }).lean();
    expect(escalatedOrder.approvalEscalated).toBe(true);
    expect(escalatedOrder.settlementEligibility).toBe('awaiting_approval');

    const stillBlocked = await request(app)
      .post(`/api/dealer/transactions/${dealerTransactionId}/preference`)
      .set('Authorization', `Bearer ${fixtures.dealerToken}`)
      .send({ preference: 'marketplace' });
    expect(stillBlocked.status).toBe(409);

    // Admin approves order -> now eligible
    const approveRes = await request(app)
      .post(`/api/purchase-approvals/${orderId}/approve`)
      .set('Authorization', `Bearer ${fixtures.adminToken}`)
      .send({ note: 'Verified GRN and invoice' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.eligibilityCheck.eligible).toBe(true);

    // Dealer chooses Option A: Marketplace conversion
    const convRes = await request(app)
      .post(`/api/dealer/transactions/${dealerTransactionId}/preference`)
      .set('Authorization', `Bearer ${fixtures.dealerToken}`)
      .send({ preference: 'marketplace' });
    expect(convRes.status).toBe(200);
    expect(convRes.body.data.preference).toBe('marketplace');

    // Dealer now has 500 spendable SB and can buy Dealer Two's 300 SB belt!
    const dealerWallet = await request(app)
      .get('/api/wallet')
      .set('Authorization', `Bearer ${fixtures.dealerToken}`);
    expect(dealerWallet.body.data.availableSpareBucks).toBe(500);
    expect(dealerWallet.body.data.pendingBalance).toBe(0);

    const spendRes = await request(app)
      .post('/api/wallet/pay')
      .set('Authorization', `Bearer ${fixtures.dealerToken}`)
      .send({ productId: String(fixtures.partDealer2._id), quantity: 1, useSpareBucks: true });
    expect(spendRes.status).toBe(201);

    const dealerWalletAfter = await request(app)
      .get('/api/wallet')
      .set('Authorization', `Bearer ${fixtures.dealerToken}`);
    expect(dealerWalletAfter.body.data.availableSpareBucks).toBe(200);

    // Ledger reconciliation proves single-paisa accuracy
    expect((await reconcileUserWallet(fixtures.buyerUser._id)).balanced).toBe(true);
    expect((await reconcileUserWallet(fixtures.dealerUser._id)).balanced).toBe(true);
    expect((await reconcileUserWallet(fixtures.dealer2User._id)).balanced).toBe(true);
    expect((await reconcileGlobalLedger()).balanced).toBe(true);
  });

  it('encrypts bank accounts, requires verification, blocks unauthorized withdrawal, and processes sandbox settlement', async () => {
    await topUpAndConfirm(fixtures.buyerToken, 500, 'evt-topup-bank');

    const payRes = await request(app)
      .post('/api/wallet/pay')
      .set('Authorization', `Bearer ${fixtures.buyerToken}`)
      .send({ productId: String(fixtures.part500._id), quantity: 1, useSpareBucks: true });
    const { orderId } = payRes.body.data.order;

    // Fast-forward holding + approve
    await PurchaseOrder.updateOne({ orderId }, { $set: { holdingEndTime: new Date(Date.now() - 10_000) } });
    await request(app)
      .post(`/api/purchase-approvals/${orderId}/approve`)
      .set('Authorization', `Bearer ${fixtures.adminToken}`)
      .send({ note: 'OK' });

    // Buyer (factory) cannot create bank account
    const factoryBank = await request(app)
      .post('/api/bank-accounts')
      .set('Authorization', `Bearer ${fixtures.buyerToken}`)
      .send({ accountHolderName: 'X', accountNumber: '123456789012', ifsc: 'HDFC0001234', bankName: 'HDFC' });
    expect(factoryBank.status).toBe(403);

    // Dealer adds bank account -> encrypted in DB, masked in API
    const bankRes = await request(app)
      .post('/api/bank-accounts')
      .set('Authorization', `Bearer ${fixtures.dealerToken}`)
      .send({
        accountHolderName: 'Dealer One Spares Pvt Ltd',
        accountNumber: '123456789012',
        ifsc: 'HDFC0001234',
        bankName: 'HDFC Bank',
      });
    expect(bankRes.status).toBe(201);
    expect(bankRes.body.data.maskedAccountNumber).toMatch(/9012$/);
    expect(bankRes.body.data.encryptedAccountNumber).toBeUndefined();
    const bankId = bankRes.body.data._id;

    const rawBankDoc = await BankAccount.findById(bankId).select('+encryptedAccountNumber +encryptedIFSC').lean();
    expect(rawBankDoc.encryptedAccountNumber.startsWith('v1:')).toBe(true);
    expect(rawBankDoc.encryptedAccountNumber).not.toContain('123456789012');
    expect(rawBankDoc.encryptedIFSC).not.toContain('HDFC0001234');

    // Unverified bank account blocked for settlement
    const unverifiedReq = await request(app)
      .post('/api/dealer/settlements/request')
      .set('Authorization', `Bearer ${fixtures.dealerToken}`)
      .send({ orderId, bankAccountId: bankId });
    expect(unverifiedReq.status).toBe(400);
    expect(unverifiedReq.body.code).toBe('BANK_ACCOUNT_NOT_VERIFIED');

    // Verify bank account (sandbox)
    const verifyRes = await request(app)
      .post(`/api/bank-accounts/${bankId}/verify`)
      .set('Authorization', `Bearer ${fixtures.dealerToken}`);
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.account.verificationStatus).toBe('verified');

    // Unauthorized Dealer Two CANNOT withdraw Dealer One's order
    const unauthWithdraw = await request(app)
      .post('/api/dealer/settlements/request')
      .set('Authorization', `Bearer ${fixtures.dealer2Token}`)
      .send({ orderId });
    expect(unauthWithdraw.status).toBe(403);

    // Authorized Dealer One requests bank settlement
    const stlRes = await request(app)
      .post('/api/dealer/settlements/request')
      .set('Authorization', `Bearer ${fixtures.dealerToken}`)
      .send({ orderId, bankAccountId: bankId });
    expect(stlRes.status).toBe(201);
    const { settlementId } = stlRes.body.data.settlement;

    // Duplicate settlement request blocked
    const dupStl = await request(app)
      .post('/api/dealer/settlements/request')
      .set('Authorization', `Bearer ${fixtures.dealerToken}`)
      .send({ orderId, bankAccountId: bankId });
    expect(dupStl.status).toBe(409);

    // Delete bank account blocked while active settlement exists
    const delBlocked = await request(app)
      .delete(`/api/bank-accounts/${bankId}`)
      .set('Authorization', `Bearer ${fixtures.dealerToken}`);
    expect(delBlocked.status).toBe(409);

    // Persistent settlement job submits to sandbox (NEVER fabricates real completed transfer)
    await SpareBucksJob.updateOne({ idempotencyKey: `settlement:${settlementId}` }, { $set: { nextRunAt: new Date(Date.now() - 1000) } });
    await processDueJobs();
    const afterJob = await Settlement.findOne({ settlementId }).lean();
    expect(afterJob.status).toBe('test_submitted');
    expect(afterJob.isSandbox).toBe(true);

    // Gateway webhook confirms completion -> ledger moves reserved -> bank_settlement_clearing
    const completeWh = await sendSignedWebhook({
      eventId: 'evt-stl-done-1',
      event: 'settlement.processed',
      data: { gatewayReference: afterJob.gatewayReference },
    });
    expect(completeWh.status).toBe(200);
    expect((await reconcileUserWallet(fixtures.dealerUser._id)).balanced).toBe(true);
    expect((await reconcileGlobalLedger()).balanced).toBe(true);
  });

  it('locks funds on purchase rejection, processes idempotent refund, and notifies both parties', async () => {
    await topUpAndConfirm(fixtures.buyerToken, 500, 'evt-topup-reject');

    const payRes = await request(app)
      .post('/api/wallet/pay')
      .set('Authorization', `Bearer ${fixtures.buyerToken}`)
      .send({ productId: String(fixtures.part500._id), quantity: 1, useSpareBucks: true });
    const { orderId, dealerTransactionId } = payRes.body.data.order;

    // Admin rejects order
    const rejectRes = await request(app)
      .post(`/api/purchase-approvals/${orderId}/reject`)
      .set('Authorization', `Bearer ${fixtures.adminToken}`)
      .send({ reason: 'Defective shipment returned during QC' });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.reservationStatus).toBe('locked');

    // Dealer cannot spend or withdraw rejected funds
    const blockedPref = await request(app)
      .post(`/api/dealer/transactions/${dealerTransactionId}/preference`)
      .set('Authorization', `Bearer ${fixtures.dealerToken}`)
      .send({ preference: 'marketplace' });
    expect(blockedPref.status).toBe(409);

    // Process persistent refund job
    await processDueJobs();

    const buyerWallet = await request(app)
      .get('/api/wallet')
      .set('Authorization', `Bearer ${fixtures.buyerToken}`);
    expect(buyerWallet.body.data.availableSpareBucks).toBe(500);

    const dealerWallet = await request(app)
      .get('/api/wallet')
      .set('Authorization', `Bearer ${fixtures.dealerToken}`);
    expect(dealerWallet.body.data.pendingBalance).toBe(0);
    expect(dealerWallet.body.data.reservedBalance).toBe(0);

    // Both buyer and dealer received notifications
    const buyerNotifs = await Notification.countDocuments({ userId: fixtures.buyerUser._id });
    const dealerNotifs = await Notification.countDocuments({ userId: fixtures.dealerUser._id });
    expect(buyerNotifs).toBeGreaterThanOrEqual(2);
    expect(dealerNotifs).toBeGreaterThanOrEqual(2);

    expect((await reconcileGlobalLedger()).balanced).toBe(true);
  });

  it('prevents double spending under concurrent requests and enforces immutable ledger + retries', async () => {
    await topUpAndConfirm(fixtures.buyerToken, 1000, 'evt-topup-conc'); // Enough for exactly 2 x 500 SB

    const attempts = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app)
          .post('/api/wallet/pay')
          .set('Authorization', `Bearer ${fixtures.buyerToken}`)
          .send({ productId: String(fixtures.part500._id), quantity: 1, useSpareBucks: true })
      )
    );

    const successes = attempts.filter((r) => r.status === 201);
    const failures = attempts.filter((r) => r.status === 409);
    expect(successes.length).toBe(2);
    expect(failures.length).toBe(3);

    const buyerWallet = await Wallet.findOne({ userId: fixtures.buyerUser._id }).lean();
    expect(buyerWallet.availableBalance).toBe(0);
    expect((await reconcileGlobalLedger()).balanced).toBe(true);

    // Immutable ledger rejects mutations/deletes
    await expect(WalletLedger.updateMany({}, { $set: { note: 'tamper' } })).rejects.toThrow(/immutable/i);
    await expect(WalletLedger.deleteMany({})).rejects.toThrow(/immutable/i);

    // Gateway settlement eligibility gate check
    const ineligibleOrder = {
      paymentStatus: 'captured',
      purchaseApprovalStatus: 'approved',
      holdingEndTime: new Date(Date.now() - 1000),
      gatewaySettlementEligible: false,
      reservationStatus: 'held',
    };
    expect(computeSettlementEligibility(ineligibleOrder).eligible).toBe(false);

    // Settlement job retry recovery after transient error
    const firstOrderId = successes[0].body.data.order.orderId;
    await PurchaseOrder.updateOne({ orderId: firstOrderId }, { $set: { holdingEndTime: new Date(Date.now() - 1000) } });
    await request(app)
      .post(`/api/purchase-approvals/${firstOrderId}/approve`)
      .set('Authorization', `Bearer ${fixtures.adminToken}`)
      .send({ note: 'Approved' });
    const bRes = await request(app)
      .post('/api/bank-accounts')
      .set('Authorization', `Bearer ${fixtures.dealerToken}`)
      .send({ accountHolderName: 'D1', accountNumber: '987654321098', ifsc: 'ICIC0000123', bankName: 'ICICI' });
    await request(app)
      .post(`/api/bank-accounts/${bRes.body.data._id}/verify`)
      .set('Authorization', `Bearer ${fixtures.dealerToken}`);
    const sRes = await request(app)
      .post('/api/dealer/settlements/request')
      .set('Authorization', `Bearer ${fixtures.dealerToken}`)
      .send({ orderId: firstOrderId, bankAccountId: bRes.body.data._id });
    const { settlementId } = sRes.body.data.settlement;

    const spy = vi
      .spyOn(paymentGateway, 'initiateDelayedSettlement')
      .mockRejectedValueOnce(new Error('Transient gateway timeout'));
    await SpareBucksJob.updateOne({ idempotencyKey: `settlement:${settlementId}` }, { $set: { nextRunAt: new Date(Date.now() - 1000) } });
    const firstRun = await processDueJobs();
    expect(firstRun.some((j) => j.status === 'failed')).toBe(true);

    spy.mockRestore();
    // Simulate original job exhausting retries (dead_letter) so recovery runs via RETRY_FAILED_TRANSACTION
    await SpareBucksJob.updateOne(
      { idempotencyKey: `settlement:${settlementId}` },
      { $set: { status: 'dead_letter', nextRunAt: new Date(Date.now() + 60 * 60 * 1000) } }
    );
    await Settlement.updateOne({ settlementId }, { $set: { status: 'failed' } });
    await enqueueJob({
      type: JOB_TYPES.RETRY_FAILED_TRANSACTION,
      idempotencyKey: `retry:${settlementId}`,
      payload: { settlementId },
      nextRunAt: new Date(Date.now() - 1000),
    });
    await processDueJobs();
    const recovered = await Settlement.findOne({ settlementId }).lean();
    expect(recovered.status).toBe('test_submitted');
    expect(recovered.retryCount).toBe(1);

    // Reconciliation job confirms global double-entry integrity
    await enqueueJob({
      type: JOB_TYPES.PAYMENT_RECONCILIATION,
      idempotencyKey: 'recon-test-1',
      nextRunAt: new Date(Date.now() - 1000),
    });
    const reconRun = await processDueJobs();
    const reconJob = reconRun.find((j) => j.type === JOB_TYPES.PAYMENT_RECONCILIATION);
    expect(reconJob.outcome.ledgerBalanced).toBe(true);
  });

  it('supports non-whole-rupee gateway order (199.50 INR) and blocks whole-rupee SB conversion cleanly', async () => {
    const payRes = await request(app)
      .post('/api/wallet/pay')
      .set('Authorization', `Bearer ${fixtures.buyerToken}`)
      .send({
        productId: String(fixtures.part19950._id),
        quantity: 1,
        useSpareBucks: false,
      });
    expect(payRes.status).toBe(201);
    expect(payRes.body.data.order.amountInPaise).toBe(19950);
    const { gatewayOrderId } = payRes.body.data.paymentSession;

    await sendSignedWebhook({
      eventId: 'evt-paise-ord-1',
      event: 'payment.captured',
      data: { gatewayOrderId, gatewayPaymentId: 'pay_paise_1', amountInPaise: 19950 },
    });

    const ord = await PurchaseOrder.findOne({ gatewayOrderId }).lean();
    await PurchaseOrder.updateOne({ _id: ord._id }, { $set: { holdingEndTime: new Date(Date.now() - 1000) } });
    await request(app)
      .post(`/api/purchase-approvals/${ord.orderId}/approve`)
      .set('Authorization', `Bearer ${fixtures.adminToken}`)
      .send({ note: 'Approved' });

    const convFail = await request(app)
      .post(`/api/dealer/transactions/${ord.dealerTransactionId}/preference`)
      .set('Authorization', `Bearer ${fixtures.dealerToken}`)
      .send({ preference: 'marketplace' });
    expect(convFail.status).toBe(400);
    expect(convFail.body.code).toBe('WHOLE_RUPEE_REQUIRED');
  });
});
