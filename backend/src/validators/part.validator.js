const { z } = require('zod');
const { SUPPLIER_TYPE_LIST } = require('../constants/supplierTypes');
const {
  objectIdSchema,
  preprocessArray,
  preprocessJsonValue,
  booleanQuerySchema,
} = require('./shared');

const PART_CONDITIONS = ['new', 'refurbished', 'used'];
const AVAILABILITY_STATUSES = ['in_stock', 'low_stock', 'out_of_stock', 'made_to_order'];

function normalizeSpecifications(val) {
  const parsed = preprocessJsonValue(val);
  if (parsed === undefined) return undefined;
  if (Array.isArray(parsed)) {
    const mapObj = {};
    for (const entry of parsed) {
      if (entry && entry.key && entry.value !== undefined) {
        mapObj[String(entry.key).trim()] = String(entry.value).trim();
      }
    }
    return mapObj;
  }
  if (parsed && typeof parsed === 'object') {
    const mapObj = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (k.trim() && v !== undefined && v !== null) {
        mapObj[k.trim()] = String(v).trim();
      }
    }
    return mapObj;
  }
  return parsed;
}

const specificationsSchema = z.preprocess(
  normalizeSpecifications,
  z.record(z.string().trim().min(1), z.string().trim()).optional().default({})
);

const createPartSchema = z.object({
  name: z.string().trim().min(2, 'Part name is required').max(200),
  partNumber: z.string().trim().min(1, 'Part number is required').max(100),
  description: z.string().trim().min(5, 'Description is required').max(4000),
  industryIds: z.preprocess(
    preprocessArray,
    z.array(objectIdSchema).min(1, 'At least one industryId is required')
  ),
  machineryCategories: z.preprocess(
    preprocessArray,
    z.array(z.string().trim().min(1)).optional().default([])
  ),
  componentCategory: z.string().trim().min(1, 'Component category is required').max(120),
  manufacturer: z.string().trim().min(1, 'Manufacturer is required').max(120),
  specifications: specificationsSchema,
  images: z.preprocess(preprocessArray, z.array(z.string().trim().min(1)).optional().default([])),
  price: z.coerce.number().min(0, 'Price must be >= 0'),
  currency: z.string().trim().toUpperCase().min(3).max(5).optional().default('INR'),
  availableQuantity: z.coerce.number().min(0, 'Available quantity must be >= 0'),
  lowStockThreshold: z.coerce.number().min(0).optional().default(5),
  minimumOrderQuantity: z.coerce.number().int().min(1).optional().default(1),
  condition: z.enum(PART_CONDITIONS).optional().default('new'),
  availabilityStatus: z.enum(AVAILABILITY_STATUSES).optional(),
});

const updatePartSchema = z.object({
  name: z.string().trim().min(2).max(200).optional(),
  partNumber: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().min(5).max(4000).optional(),
  industryIds: z
    .preprocess(preprocessArray, z.array(objectIdSchema).min(1, 'At least one industryId is required'))
    .optional(),
  machineryCategories: z.preprocess(preprocessArray, z.array(z.string().trim().min(1))).optional(),
  componentCategory: z.string().trim().min(1).max(120).optional(),
  manufacturer: z.string().trim().min(1).max(120).optional(),
  specifications: z.preprocess(
    normalizeSpecifications,
    z.record(z.string().trim().min(1), z.string().trim())
  ).optional(),
  images: z.preprocess(preprocessArray, z.array(z.string().trim().min(1))).optional(),
  price: z.coerce.number().min(0).optional(),
  currency: z.string().trim().toUpperCase().min(3).max(5).optional(),
  availableQuantity: z.coerce.number().min(0).optional(),
  lowStockThreshold: z.coerce.number().min(0).optional(),
  minimumOrderQuantity: z.coerce.number().int().min(1).optional(),
  condition: z.enum(PART_CONDITIONS).optional(),
  availabilityStatus: z.enum(AVAILABILITY_STATUSES).optional(),
  isActive: booleanQuerySchema.optional(),
});

const updateStockSchema = z.object({
  availableQuantity: z.coerce.number().min(0, 'Available quantity must be >= 0'),
  availabilityStatus: z.enum(AVAILABILITY_STATUSES).optional(),
});

const partIdParamsSchema = z.object({
  id: objectIdSchema,
});

const searchPartsQuerySchema = z.object({
  q: z.string().trim().optional(),
  industryId: objectIdSchema.optional(),
  componentCategory: z.string().trim().optional(),
  machinery: z.string().trim().optional(),
  supplierType: z.enum(SUPPLIER_TYPE_LIST).optional(),
  supplierId: objectIdSchema.optional(),
  brand: z.string().trim().optional(),
  manufacturer: z.string().trim().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  availabilityStatus: z.enum(AVAILABILITY_STATUSES).optional(),
  condition: z.enum(PART_CONDITIONS).optional(),
  city: z.string().trim().optional(),
  state: z.string().trim().optional(),
  verifiedOnly: booleanQuerySchema.optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().min(1).max(5000).optional(),
  includeInactive: booleanQuerySchema.optional(),
  sort: z
    .enum(['relevance', 'price_asc', 'price_desc', 'newest', 'distance'])
    .optional()
    .default('newest'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(12),
});

module.exports = {
  createPartSchema,
  updatePartSchema,
  updateStockSchema,
  partIdParamsSchema,
  searchPartsQuerySchema,
};
