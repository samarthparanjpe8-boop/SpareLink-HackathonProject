const { z } = require('zod');
const { objectIdSchema } = require('./request.validator');

const forecastQuerySchema = {
  query: z.object({
    industryId: objectIdSchema.optional(),
    horizonDays: z.coerce.number().int().min(7).max(180).optional(),
    refresh: z.enum(['true', 'false']).optional(),
  }),
};

const chatRequestSchema = {
  body: z.object({
    message: z
      .string()
      .trim()
      .min(1, 'Message cannot be empty')
      .max(1000, 'Message cannot exceed 1000 characters'),
    conversationId: objectIdSchema.optional(),
  }),
};

const chatHistoryParamSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};

const nearbyGeoQuerySchema = {
  query: z.object({
    lat: z.coerce.number().min(-90).max(90),
    lng: z.coerce.number().min(-180).max(180),
    radiusKm: z.coerce.number().min(1).max(2000).default(100),
    industryId: objectIdSchema.optional(),
    supplierType: z.string().trim().optional(),
    verifiedOnly: z.enum(['true', 'false']).optional(),
    limit: z.coerce.number().int().min(1).max(50).optional(),
  }),
};

module.exports = {
  forecastQuerySchema,
  chatRequestSchema,
  chatHistoryParamSchema,
  nearbyGeoQuerySchema,
};
