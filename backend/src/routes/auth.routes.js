const express = require('express');
const authController = require('../controllers/auth.controller');
const { protect } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const { uploadSupplierMedia } = require('../middlewares/upload.middleware');
const { authLimiter } = require('../middlewares/rateLimit.middleware');
const {
  registerFactorySchema,
  registerSupplierSchema,
  loginSchema,
} = require('../validators/auth.validator');

const router = express.Router();

router.post(
  '/register/factory',
  authLimiter,
  validate({ body: registerFactorySchema }),
  authController.registerFactory
);

router.post(
  '/register/supplier',
  authLimiter,
  uploadSupplierMedia,
  validate({ body: registerSupplierSchema }),
  authController.registerSupplier
);

router.post('/login', authLimiter, validate({ body: loginSchema }), authController.login);

router.get('/me', protect, authController.getMe);

module.exports = router;
