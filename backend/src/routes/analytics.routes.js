const express = require('express');
const controller = require('../controllers/analytics.controller');
const { protect, authorize } = require('../middlewares/part2AuthBridge');

const router = express.Router();

router.use(protect);

router.get('/factory', authorize('factory'), controller.getFactoryAnalytics);
router.get('/supplier', authorize('supplier'), controller.getSupplierAnalytics);

module.exports = router;
