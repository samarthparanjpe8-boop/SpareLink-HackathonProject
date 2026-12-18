const express = require('express');
const factoryController = require('../controllers/factory.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const { ROLES } = require('../constants/roles');
const {
  updateFactoryProfileSchema,
  savedSupplierBodySchema,
  savedSupplierParamsSchema,
} = require('../validators/profile.validator');

const router = express.Router();

router.use(protect, authorize(ROLES.FACTORY));

router.put(
  '/profile',
  validate({ body: updateFactoryProfileSchema }),
  factoryController.updateFactoryProfile
);

router.get('/saved-suppliers', factoryController.getSavedSuppliers);

router.post(
  '/saved-suppliers',
  validate({ body: savedSupplierBodySchema }),
  factoryController.saveSupplier
);

router.delete(
  '/saved-suppliers/:supplierId',
  validate({ params: savedSupplierParamsSchema }),
  factoryController.removeSavedSupplier
);

router.delete(
  '/saved-suppliers',
  validate({ body: savedSupplierBodySchema }),
  factoryController.removeSavedSupplier
);

module.exports = router;
