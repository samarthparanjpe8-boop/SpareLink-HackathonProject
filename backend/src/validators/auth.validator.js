const { z } = require('zod');
const { SUPPLIER_TYPE_LIST } = require('../constants/supplierTypes');
const {
  objectIdSchema,
  preprocessArray,
  preprocessJsonValue,
  coordinatesSchema,
} = require('./shared');

const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

const baseCredentialsSchema = {
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().toLowerCase().email('Valid email address is required'),
  phone: z.string().trim().min(7, 'Valid phone number is required').max(20),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
};

const locationFieldsSchema = {
  address: z.string().trim().min(3, 'Address is required').max(300),
  city: z.string().trim().min(2, 'City is required').max(100),
  state: z.string().trim().min(2, 'State is required').max(100),
  pinCode: z.string().trim().min(4, 'PIN code is required').max(20),
  coordinates: coordinatesSchema,
};

const registerFactorySchema = z.object({
  ...baseCredentialsSchema,
  companyName: z.string().trim().min(2, 'Company name is required').max(160),
  description: z.string().trim().max(2000).optional().default(''),
  industries: z.preprocess(
    preprocessArray,
    z.array(objectIdSchema).min(1, 'Select at least one industry vertical')
  ),
  machinery: z.preprocess(preprocessArray, z.array(z.string().trim().min(1)).optional().default([])),
  ...locationFieldsSchema,
  procurementPreferences: z
    .preprocess(
      preprocessJsonValue,
      z
        .object({
          preferredRadiusKm: z.coerce.number().min(1).max(5000).optional(),
          preferredSupplierTypes: z.array(z.enum(SUPPLIER_TYPE_LIST)).optional(),
          alertLeadDays: z.coerce.number().int().min(1).max(365).optional(),
        })
        .optional()
    )
    .optional(),
});

const registerSupplierSchema = z.object({
  ...baseCredentialsSchema,
  businessName: z.string().trim().min(2, 'Business name is required').max(160),
  description: z.string().trim().max(2000).optional().default(''),
  supplierType: z.enum(SUPPLIER_TYPE_LIST, {
    errorMap: () => ({ message: 'Invalid supplierType' }),
  }),
  industriesServed: z.preprocess(
    preprocessArray,
    z.array(objectIdSchema).min(1, 'Select at least one industry served')
  ),
  machinerySupported: z.preprocess(
    preprocessArray,
    z.array(z.string().trim().min(1)).optional().default([])
  ),
  componentCategories: z.preprocess(
    preprocessArray,
    z.array(z.string().trim().min(1)).optional().default([])
  ),
  brandsSupported: z.preprocess(
    preprocessArray,
    z.array(z.string().trim().min(1)).optional().default([])
  ),
  servicesOffered: z.preprocess(
    preprocessArray,
    z.array(z.string().trim().min(1)).optional().default([])
  ),
  ...locationFieldsSchema,
  gstNumber: z
    .string()
    .trim()
    .toUpperCase()
    .optional()
    .transform((val) => (val === '' ? undefined : val))
    .refine((val) => !val || GST_REGEX.test(val), {
      message: 'Invalid GST number format (e.g. 27AABCU9603R1ZM)',
    }),
  logoUrl: z.string().trim().optional(),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Valid email address is required'),
  password: z.string().min(1, 'Password is required'),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Valid email address is required'),
});

const resetPasswordParamsSchema = z.object({
  token: z.string().trim().min(16, 'Valid reset token is required'),
});

const resetPasswordBodySchema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

module.exports = {
  registerFactorySchema,
  registerSupplierSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordParamsSchema,
  resetPasswordBodySchema,
  GST_REGEX,
};
