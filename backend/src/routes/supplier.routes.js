const express = require('express');
const { z } = require('zod');
const supplierController = require('../controllers/supplier.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const { uploadSupplierMedia } = require('../middlewares/upload.middleware');
const { ROLES } = require('../constants/roles');
const { SUPPLIER_TYPE_LIST } = require('../constants/supplierTypes');
const { updateSupplierProfileSchema } = require('../validators/profile.validator');
const { objectIdSchema, booleanQuerySchema } = require('../validators/shared');

const router = express.Router();

const listSuppliersQuerySchema = z.object({
  industryId: objectIdSchema.optional(),
  supplierType: z.enum(SUPPLIER_TYPE_LIST).optional(),
  category: z.string().trim().optional(),
  brand: z.string().trim().optional(),
  city: z.string().trim().optional(),
  state: z.string().trim().optional(),
  verified: booleanQuerySchema.optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().min(1).max(5000).optional(),
  search: z.string().trim().optional(),
  sort: z.enum(['verified_first', 'newest', 'alphabetical', 'distance']).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(12),
});

router.get('/', validate({ query: listSuppliersQuerySchema }), supplierController.listSuppliers);

router.put(
  '/profile',
  protect,
  authorize(ROLES.SUPPLIER),
  uploadSupplierMedia,
  validate({ body: updateSupplierProfileSchema }),
  supplierController.updateSupplierProfile
);

router.get(
  '/:id',
  validate({ params: z.object({ id: objectIdSchema }) }),
  supplierController.getSupplierById
);

module.exports = router;
