const { z } = require('zod');
const { SUPPLIER_TYPE_LIST } = require('../constants/supplierTypes');
const { GST_REGEX } = require('./auth.validator');
const {
  objectIdSchema,
  preprocessArray,
  preprocessJsonValue,
  coordinatesSchema,
} = require('./shared');

const updateFactoryProfileSchema = z
  .object({
    companyName: z.string().trim().min(2).max(160).optional(),
    description: z.string().trim().max(2000).optional(),
    industries: z
      .preprocess(
        preprocessArray,
        z.array(objectIdSchema).min(1, 'At least one industry must remain selected')
      )
      .optional(),
    machinery: z.preprocess(preprocessArray, z.array(z.string().trim().min(1))).optional(),
    address: z.string().trim().min(3).max(300).optional(),
    city: z.string().trim().min(2).max(100).optional(),
    state: z.string().trim().min(2).max(100).optional(),
    pinCode: z.string().trim().min(4).max(20).optional(),
    coordinates: coordinatesSchema.optional(),
    contactName: z.string().trim().min(2).max(120).optional(),
    contactPhone: z.string().trim().min(7).max(20).optional(),
    procurementPreferences: z
      .preprocess(
        preprocessJsonValue,
        z.object({
          preferredRadiusKm: z.coerce.number().min(1).max(5000).optional(),
          preferredSupplierTypes: z.array(z.enum(SUPPLIER_TYPE_LIST)).optional(),
          alertLeadDays: z.coerce.number().int().min(1).max(365).optional(),
        })
      )
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for profile update',
  });

const updateSupplierProfileSchema = z
  .object({
    businessName: z.string().trim().min(2).max(160).optional(),
    description: z.string().trim().max(2000).optional(),
    supplierType: z.enum(SUPPLIER_TYPE_LIST).optional(),
    industriesServed: z
      .preprocess(
        preprocessArray,
        z.array(objectIdSchema).min(1, 'At least one industry served must remain selected')
      )
      .optional(),
    machinerySupported: z.preprocess(preprocessArray, z.array(z.string().trim().min(1))).optional(),
    componentCategories: z
      .preprocess(preprocessArray, z.array(z.string().trim().min(1)))
      .optional(),
    brandsSupported: z.preprocess(preprocessArray, z.array(z.string().trim().min(1))).optional(),
    servicesOffered: z.preprocess(preprocessArray, z.array(z.string().trim().min(1))).optional(),
    address: z.string().trim().min(3).max(300).optional(),
    city: z.string().trim().min(2).max(100).optional(),
    state: z.string().trim().min(2).max(100).optional(),
    pinCode: z.string().trim().min(4).max(20).optional(),
    coordinates: coordinatesSchema.optional(),
    contactName: z.string().trim().min(2).max(120).optional(),
    contactPhone: z.string().trim().min(7).max(20).optional(),
    gstNumber: z
      .string()
      .trim()
      .toUpperCase()
      .optional()
      .transform((val) => (val === '' ? undefined : val))
      .refine((val) => !val || GST_REGEX.test(val), {
        message: 'Invalid GST number format',
      }),
    logoUrl: z.string().trim().optional(),
  });

const savedSupplierBodySchema = z.object({
  supplierId: objectIdSchema,
});

const savedSupplierParamsSchema = z.object({
  supplierId: objectIdSchema,
});

module.exports = {
  updateFactoryProfileSchema,
  updateSupplierProfileSchema,
  savedSupplierBodySchema,
  savedSupplierParamsSchema,
};
