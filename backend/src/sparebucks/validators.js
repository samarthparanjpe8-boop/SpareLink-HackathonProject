const { z } = require('zod');
const { objectIdSchema } = require('../validators/shared');
const {
  DEALER_SETTLEMENT_PREFERENCES,
  WALLET_TXN_TYPES,
  WALLET_TXN_STATUSES,
  PURCHASE_APPROVAL_STATUSES,
  SETTLEMENT_STATUSES,
} = require('./constants');

const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const ACCOUNT_NUMBER_REGEX = /^\d{9,18}$/;

const safeIntPaise = z
  .number({ invalid_type_error: 'Amount must be an integer in paise' })
  .int('Amount must be a whole integer in paise (no decimals)')
  .positive('Amount must be greater than 0')
  .refine(Number.isSafeInteger, 'Amount exceeds safe integer range');

const wholeRupeePaise = safeIntPaise.refine(
  (n) => n % 100 === 0,
  'Amount must be a whole-rupee multiple of 100 paise (1 SpareBuck = 100 paise)'
);

const safeIntSpareBucks = z
  .number({ invalid_type_error: 'spareBucks must be a whole integer' })
  .int('spareBucks must be a whole integer')
  .nonnegative('spareBucks cannot be negative')
  .refine(Number.isSafeInteger, 'spareBucks exceeds safe integer range');

const addFundsSchema = {
  body: z
    .object({
      amountInPaise: wholeRupeePaise.optional(),
      spareBucks: z
        .number()
        .int('spareBucks must be a whole integer')
        .positive('spareBucks must be greater than 0')
        .refine(Number.isSafeInteger, 'spareBucks exceeds safe integer range')
        .optional(),
      orderAmountInPaise: safeIntPaise.optional(),
      idempotencyKey: z.string().trim().min(8).max(128).optional(),
    })
    .refine(
      (data) =>
        (data.amountInPaise !== undefined && data.spareBucks === undefined) ||
        (data.amountInPaise === undefined && data.spareBucks !== undefined),
      { message: 'Provide exactly one of amountInPaise or spareBucks' }
    ),
};

const walletTransactionsQuerySchema = {
  query: z.object({
    type: z.enum(Object.values(WALLET_TXN_TYPES)).optional(),
    status: z.enum(Object.values(WALLET_TXN_STATUSES)).optional(),
    orderId: z.string().trim().max(64).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

const marketplacePaySchema = {
  body: z.object({
    productId: objectIdSchema,
    quantity: z.number().int().min(1).max(100000).default(1),
    useSpareBucks: z.boolean().default(true),
    spareBucksToUse: safeIntSpareBucks.optional(),
    allowPartialPayment: z.boolean().default(false),
    assignedApproverId: objectIdSchema.optional(),
    idempotencyKey: z.string().trim().min(8).max(128).optional(),
  }),
};

const orderIdParamSchema = {
  params: z.object({
    orderId: z.string().trim().min(4).max(64),
  }),
};

const transactionIdParamSchema = {
  params: z.object({
    transactionId: z.string().trim().min(4).max(64),
  }),
};

const dealerTransactionsQuerySchema = {
  query: z.object({
    approvalStatus: z.enum(Object.values(PURCHASE_APPROVAL_STATUSES)).optional(),
    settlementPreference: z.enum(Object.values(DEALER_SETTLEMENT_PREFERENCES)).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

const dealerPreferenceSchema = {
  params: transactionIdParamSchema.params,
  body: z.object({
    preference: z.enum([
      DEALER_SETTLEMENT_PREFERENCES.MARKETPLACE,
      DEALER_SETTLEMENT_PREFERENCES.BANK_SETTLEMENT,
    ]),
    bankAccountId: objectIdSchema.optional(),
    idempotencyKey: z.string().trim().min(8).max(128).optional(),
  }),
};

const settlementListQuerySchema = {
  query: z.object({
    status: z.enum(Object.values(SETTLEMENT_STATUSES)).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

const settlementRequestSchema = {
  body: z.object({
    orderId: z.string().trim().min(4).max(64),
    bankAccountId: objectIdSchema.optional(),
    idempotencyKey: z.string().trim().min(8).max(128).optional(),
  }),
};

const createBankAccountSchema = {
  body: z.object({
    accountHolderName: z.string().trim().min(2).max(120),
    accountNumber: z
      .string()
      .trim()
      .regex(ACCOUNT_NUMBER_REGEX, 'Account number must be 9 to 18 digits'),
    ifsc: z
      .string()
      .trim()
      .toUpperCase()
      .regex(IFSC_REGEX, 'Invalid Indian IFSC code format (e.g., HDFC0001234)'),
    bankName: z.string().trim().min(2).max(120),
    isDefault: z.boolean().optional(),
  }),
};

const bankAccountIdParamSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};

const approvalsQuerySchema = {
  query: z.object({
    status: z.enum(Object.values(PURCHASE_APPROVAL_STATUSES)).optional(),
    escalatedOnly: z
      .enum(['true', 'false'])
      .transform((v) => v === 'true')
      .optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

const approveOrderSchema = {
  params: orderIdParamSchema.params,
  body: z
    .object({
      note: z.string().trim().max(1000).optional(),
    })
    .optional(),
};

const rejectOrderSchema = {
  params: orderIdParamSchema.params,
  body: z.object({
    reason: z.string().trim().min(5, 'Rejection reason must be at least 5 characters').max(1000),
  }),
};

module.exports = {
  IFSC_REGEX,
  ACCOUNT_NUMBER_REGEX,
  addFundsSchema,
  walletTransactionsQuerySchema,
  marketplacePaySchema,
  orderIdParamSchema,
  transactionIdParamSchema,
  dealerTransactionsQuerySchema,
  dealerPreferenceSchema,
  settlementListQuerySchema,
  settlementRequestSchema,
  createBankAccountSchema,
  bankAccountIdParamSchema,
  approvalsQuerySchema,
  approveOrderSchema,
  rejectOrderSchema,
};
