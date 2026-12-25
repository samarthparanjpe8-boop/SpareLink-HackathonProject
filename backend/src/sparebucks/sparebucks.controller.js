const asyncHandler = require('../utils/asyncHandler');
const { executeIdempotent } = require('./services/idempotency.service');
const walletService = require('./services/wallet.service');
const purchaseOrderService = require('./services/purchaseOrder.service');
const bankAccountService = require('./services/bankAccount.service');
const settlementService = require('./services/settlement.service');
const webhookService = require('./services/webhook.service');

function readIdempotencyKey(req) {
  const headerKey = req.headers['idempotency-key'];
  if (typeof headerKey === 'string' && headerKey.trim()) {
    return headerKey.trim();
  }
  return req.body?.idempotencyKey;
}

const getWallet = asyncHandler(async (req, res) => {
  const data = await walletService.getWallet(req.user._id);
  res.status(200).json({ success: true, data });
});

const getWalletSummary = asyncHandler(async (req, res) => {
  const data = await walletService.getWalletSummary(req.user._id);
  res.status(200).json({ success: true, data });
});

const getWalletTransactions = asyncHandler(async (req, res) => {
  const result = await walletService.listWalletTransactions(req.user._id, req.query);
  res.status(200).json({ success: true, ...result });
});

const addFunds = asyncHandler(async (req, res) => {
  const key = readIdempotencyKey(req);
  const outcome = await executeIdempotent({
    userId: req.user._id,
    endpoint: 'POST /api/wallet/add-funds',
    key,
    payload: req.body,
    handler: async () => {
      const data = await walletService.initiateAddFunds({
        userId: req.user._id,
        userRole: req.user.role,
        amountInPaise: req.body.amountInPaise,
        spareBucks: req.body.spareBucks,
        orderAmountInPaise: req.body.orderAmountInPaise,
        idempotencyKey: key,
      });
      return { statusCode: 201, body: { success: true, data } };
    },
  });
  res.status(outcome.statusCode).json(
    outcome.replayed ? { ...outcome.body, idempotentReplay: true } : outcome.body
  );
});

const payMarketplace = asyncHandler(async (req, res) => {
  const key = readIdempotencyKey(req);
  const outcome = await executeIdempotent({
    userId: req.user._id,
    endpoint: 'POST /api/wallet/pay',
    key,
    payload: req.body,
    handler: async () => {
      const data = await purchaseOrderService.payMarketplaceOrder({
        buyerId: req.user._id,
        buyerRole: req.user.role,
        payload: req.body,
        idempotencyKey: key,
      });
      return { statusCode: 201, body: { success: true, data } };
    },
  });
  res.status(outcome.statusCode).json(
    outcome.replayed ? { ...outcome.body, idempotentReplay: true } : outcome.body
  );
});

const getMarketplaceOrder = asyncHandler(async (req, res) => {
  const data = await purchaseOrderService.getOrderByIdForUser({
    orderId: req.params.orderId,
    user: req.user,
  });
  res.status(200).json({ success: true, data });
});

const getDealerTransactions = asyncHandler(async (req, res) => {
  const result = await purchaseOrderService.listDealerTransactions({
    dealerId: req.user._id,
    query: req.query,
  });
  res.status(200).json({ success: true, ...result });
});

const getDealerTransactionById = asyncHandler(async (req, res) => {
  const data = await purchaseOrderService.getDealerTransactionDetail({
    dealerId: req.user._id,
    transactionId: req.params.transactionId,
  });
  res.status(200).json({ success: true, data });
});

const setDealerPreference = asyncHandler(async (req, res) => {
  const key = readIdempotencyKey(req);
  const outcome = await executeIdempotent({
    userId: req.user._id,
    endpoint: `POST /api/dealer/transactions/${req.params.transactionId}/preference`,
    key,
    payload: req.body,
    handler: async () => {
      const data = await purchaseOrderService.setDealerSettlementPreference({
        dealerId: req.user._id,
        transactionId: req.params.transactionId,
        preference: req.body.preference,
        bankAccountId: req.body.bankAccountId,
        idempotencyKey: key,
      });
      return { statusCode: 200, body: { success: true, data } };
    },
  });
  res.status(outcome.statusCode).json(
    outcome.replayed ? { ...outcome.body, idempotentReplay: true } : outcome.body
  );
});

const getDealerSettlements = asyncHandler(async (req, res) => {
  const result = await settlementService.listDealerSettlements({
    dealerId: req.user._id,
    query: req.query,
  });
  res.status(200).json({ success: true, ...result });
});

const requestSettlement = asyncHandler(async (req, res) => {
  const key = readIdempotencyKey(req);
  const outcome = await executeIdempotent({
    userId: req.user._id,
    endpoint: 'POST /api/dealer/settlements/request',
    key,
    payload: req.body,
    handler: async () => {
      const data = await settlementService.requestBankSettlement({
        dealerId: req.user._id,
        orderId: req.body.orderId,
        bankAccountId: req.body.bankAccountId,
        idempotencyKey: key,
      });
      return { statusCode: 201, body: { success: true, data } };
    },
  });
  res.status(outcome.statusCode).json(
    outcome.replayed ? { ...outcome.body, idempotentReplay: true } : outcome.body
  );
});

const getBankAccounts = asyncHandler(async (req, res) => {
  const data = await bankAccountService.listBankAccounts(req.user._id);
  res.status(200).json({ success: true, data });
});

const addBankAccount = asyncHandler(async (req, res) => {
  const data = await bankAccountService.addBankAccount({
    userId: req.user._id,
    payload: req.body,
  });
  res.status(201).json({ success: true, data });
});

const verifyBankAccount = asyncHandler(async (req, res) => {
  const data = await bankAccountService.verifyBankAccount({
    userId: req.user._id,
    bankAccountId: req.params.id,
  });
  res.status(200).json({ success: true, data });
});

const deleteBankAccount = asyncHandler(async (req, res) => {
  const data = await bankAccountService.deleteBankAccount({
    userId: req.user._id,
    bankAccountId: req.params.id,
  });
  res.status(200).json({ success: true, data });
});

const getPurchaseApprovals = asyncHandler(async (req, res) => {
  const result = await purchaseOrderService.listPurchaseApprovals({
    user: req.user,
    query: req.query,
  });
  res.status(200).json({ success: true, ...result });
});

const approvePurchaseOrder = asyncHandler(async (req, res) => {
  const data = await purchaseOrderService.approvePurchaseOrder({
    orderId: req.params.orderId,
    user: req.user,
    note: req.body?.note,
  });
  res.status(200).json({ success: true, data });
});

const rejectPurchaseOrder = asyncHandler(async (req, res) => {
  const data = await purchaseOrderService.rejectPurchaseOrder({
    orderId: req.params.orderId,
    user: req.user,
    reason: req.body.reason,
  });
  res.status(200).json({ success: true, data });
});

const handlePaymentWebhook = asyncHandler(async (req, res) => {
  const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body || {}), 'utf8');
  const result = await webhookService.processGatewayWebhook({
    rawBody,
    headers: req.headers,
    body: req.body,
  });
  res.status(200).json({ success: true, data: result });
});

module.exports = {
  getWallet,
  getWalletSummary,
  getWalletTransactions,
  addFunds,
  payMarketplace,
  getMarketplaceOrder,
  getDealerTransactions,
  getDealerTransactionById,
  setDealerPreference,
  getDealerSettlements,
  requestSettlement,
  getBankAccounts,
  addBankAccount,
  verifyBankAccount,
  deleteBankAccount,
  getPurchaseApprovals,
  approvePurchaseOrder,
  rejectPurchaseOrder,
  handlePaymentWebhook,
};
