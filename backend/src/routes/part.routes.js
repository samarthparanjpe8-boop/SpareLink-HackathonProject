const express = require('express');
const partController = require('../controllers/part.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const { uploadPartImages } = require('../middlewares/upload.middleware');
const { ROLES } = require('../constants/roles');
const {
  createPartSchema,
  updatePartSchema,
  updateStockSchema,
  partIdParamsSchema,
  searchPartsQuerySchema,
} = require('../validators/part.validator');

const router = express.Router();

router.get('/', validate({ query: searchPartsQuerySchema }), partController.listParts);

router.get('/:id', validate({ params: partIdParamsSchema }), partController.getPartById);

router.post(
  '/',
  protect,
  authorize(ROLES.SUPPLIER),
  uploadPartImages,
  validate({ body: createPartSchema }),
  partController.createPart
);

router.put(
  '/:id',
  protect,
  authorize(ROLES.SUPPLIER),
  uploadPartImages,
  validate({ params: partIdParamsSchema, body: updatePartSchema }),
  partController.updatePart
);

router.delete(
  '/:id',
  protect,
  authorize(ROLES.SUPPLIER),
  validate({ params: partIdParamsSchema }),
  partController.deletePart
);

router.patch(
  '/:id/stock',
  protect,
  authorize(ROLES.SUPPLIER),
  validate({ params: partIdParamsSchema, body: updateStockSchema }),
  partController.updatePartStock
);

module.exports = router;
