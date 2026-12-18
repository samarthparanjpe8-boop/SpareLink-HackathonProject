const express = require('express');
const controller = require('../controllers/analytics.controller');
const { protect } = require('../middlewares/part2AuthBridge');
const { validatePart2 } = require('../middlewares/part2Validate');
const { nearbyGeoQuerySchema } = require('../validators/ai.validator');

const router = express.Router();

router.use(protect);

router.get('/nearby-suppliers', validatePart2(nearbyGeoQuerySchema), controller.getNearbySuppliers);

module.exports = router;
