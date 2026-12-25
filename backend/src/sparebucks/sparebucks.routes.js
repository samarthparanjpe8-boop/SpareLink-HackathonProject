const express = require('express');
const rateLimit = require('express-rate-limit');
const env = require('../config/env');
const { protect, authorize } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const { ROLES } = require('../constants/roles');
const controller = require('./sparebucks.controller');
const schemas = require('./validators');

const router = express.Router();

const financialLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  keyGenerator(req) {
    return req.user?._id?.toString() || req.ip;
  },
  message: {
    success: false,
    message: 'Too many wallet or payment requests. Please retry shortly.',
    code: 'FINANCIAL_RATE_LIMIT',
  },
});

const webhookLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  message: {
    success: false,
    message: 'Webhook rate limit exceeded.',
    code: 'WEBHOOK_RATE_LIMIT',
  },
});

// Public signed webhook (authenticated strictly by HMAC-SHA256 signature + replay protection)
router.post('/payments/webhook', webhookLimiter, controller.handlePaymentWebhook);

// Wallet endpoints (optional for factories and suppliers)
router.get('/wallet', protect, authorize(ROLES.FACTORY, ROLES.SUPPLIER), controller.getWallet);
router.get('/wallet/summary', protect, authorize(ROLES.FACTORY, ROLES.SUPPLIER), controller.getWalletSummary);
router.get(
  '/wallet/transactions',
  protect,
  authorize(ROLES.FACTORY, ROLES.SUPPLIER),
  validate(schemas.walletTransactionsQuerySchema),
  controller.getWalletTransactions
);
router.post(
  '/wallet/add-funds',
  protect,
  authorize(ROLES.FACTORY, ROLES.SUPPLIER),
  financialLimiter,
  validate(schemas.addFundsSchema),
  controller.addFunds
);

// Marketplace order payment & retrieval
router.post(
  '/wallet/pay',
  protect,
  authorize(ROLES.FACTORY, ROLES.SUPPLIER),
  financialLimiter,
  validate(schemas.marketplacePaySchema),
  controller.payMarketplace
);
router.get(
  '/marketplace/orders/:orderId',
  protect,
  authorize(ROLES.FACTORY, ROLES.SUPPLIER, ROLES.ADMIN),
  validate(schemas.orderIdParamSchema),
  controller.getMarketplaceOrder
);

// Dealer (supplier) transaction & settlement preference endpoints
router.get(
  '/dealer/transactions',
  protect,
  authorize(ROLES.SUPPLIER),
  validate(schemas.dealerTransactionsQuerySchema),
  controller.getDealerTransactions
);
router.get(
  '/dealer/transactions/:transactionId',
  protect,
  authorize(ROLES.SUPPLIER),
  validate(schemas.transactionIdParamSchema),
  controller.getDealerTransactionById
);
router.post(
  '/dealer/transactions/:transactionId/preference',
  protect,
  authorize(ROLES.SUPPLIER),
  financialLimiter,
  validate(schemas.dealerPreferenceSchema),
  controller.setDealerPreference
);
router.get(
  '/dealer/settlements',
  protect,
  authorize(ROLES.SUPPLIER),
  validate(schemas.settlementListQuerySchema),
  controller.getDealerSettlements
);
router.post(
  '/dealer/settlements/request',
  protect,
  authorize(ROLES.SUPPLIER),
  financialLimiter,
  validate(schemas.settlementRequestSchema),
  controller.requestSettlement
);

// Bank accounts (supplier-owned encrypted accounts)
router.get('/bank-accounts', protect, authorize(ROLES.SUPPLIER), controller.getBankAccounts);
router.post(
  '/bank-accounts',
  protect,
  authorize(ROLES.SUPPLIER),
  financialLimiter,
  validate(schemas.createBankAccountSchema),
  controller.addBankAccount
);
router.post(
  '/bank-accounts/:id/verify',
  protect,
  authorize(ROLES.SUPPLIER),
  financialLimiter,
  validate(schemas.bankAccountIdParamSchema),
  controller.verifyBankAccount
);
router.delete(
  '/bank-accounts/:id',
  protect,
  authorize(ROLES.SUPPLIER),
  financialLimiter,
  validate(schemas.bankAccountIdParamSchema),
  controller.deleteBankAccount
);

// Purchase approvals (viewable by owner/dealer/approver/admin; decision strictly guarded in service)
router.get(
  '/purchase-approvals',
  protect,
  authorize(ROLES.FACTORY, ROLES.SUPPLIER, ROLES.ADMIN),
  validate(schemas.approvalsQuerySchema),
  controller.getPurchaseApprovals
);
router.post(
  '/purchase-approvals/:orderId/approve',
  protect,
  authorize(ROLES.FACTORY, ROLES.SUPPLIER, ROLES.ADMIN),
  financialLimiter,
  validate(schemas.approveOrderSchema),
  controller.approvePurchaseOrder
);
router.post(
  '/purchase-approvals/:orderId/reject',
  protect,
  authorize(ROLES.FACTORY, ROLES.SUPPLIER, ROLES.ADMIN),
  financialLimiter,
  validate(schemas.rejectOrderSchema),
  controller.rejectPurchaseOrder
);

module.exports = router;
