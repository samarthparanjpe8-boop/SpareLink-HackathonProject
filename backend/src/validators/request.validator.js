const { z } = require('zod');
const { REQUEST_STATUSES, TRANSACTION_STATUSES } = require('../constants/statuses');

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ObjectId format');

const createRequestSchema = {
  body: z.object({
    sparePartId: objectIdSchema,
    industryId: objectIdSchema.optional(),
    quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
    targetPrice: z.coerce.number().min(0).optional(),
    deliveryLocation: z.string().trim().min(2, 'Delivery location is required').max(500),
    requiredDeliveryDate: z.coerce.date().optional(),
    additionalRequirements: z.string().trim().max(2000).optional(),
  }),
};

const requestIdParamSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};

const acceptRequestSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z
    .object({
      quotedPrice: z.coerce.number().min(0).optional(),
      note: z.string().trim().max(500).optional(),
    })
    .optional()
    .default({}),
};

const rejectRequestSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    rejectionReason: z.string().trim().min(3, 'Rejection reason is required').max(1000),
  }),
};

const updateRequestStatusSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    status: z.enum([
      REQUEST_STATUSES.QUOTED,
      REQUEST_STATUSES.PROCESSING,
      REQUEST_STATUSES.COMPLETED,
    ]),
    quotedPrice: z.coerce.number().min(0).optional(),
    note: z.string().trim().max(500).optional(),
  }),
};

const listRequestsQuerySchema = {
  query: z.object({
    status: z.enum(Object.values(REQUEST_STATUSES)).optional(),
    industryId: objectIdSchema.optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

const listTransactionsQuerySchema = {
  query: z.object({
    fromDate: z.coerce.date().optional(),
    toDate: z.coerce.date().optional(),
    industryId: objectIdSchema.optional(),
    category: z.string().trim().max(120).optional(),
    status: z.enum(Object.values(TRANSACTION_STATUSES)).optional(),
    counterpartyId: objectIdSchema.optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

const transactionIdParamSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};

module.exports = {
  objectIdSchema,
  createRequestSchema,
  requestIdParamSchema,
  acceptRequestSchema,
  rejectRequestSchema,
  updateRequestStatusSchema,
  listRequestsQuerySchema,
  listTransactionsQuerySchema,
  transactionIdParamSchema,
};
