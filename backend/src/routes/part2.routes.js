const express = require('express');
const requestRoutes = require('./request.routes');
const transactionRoutes = require('./transaction.routes');
const notificationRoutes = require('./notification.routes');
const analyticsRoutes = require('./analytics.routes');
const geoRoutes = require('./geo.routes');
const aiRoutes = require('../ai/ai.routes');

const router = express.Router();

router.use('/requests', requestRoutes);
router.use('/transactions', transactionRoutes);
router.use('/notifications', notificationRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/geo', geoRoutes);
router.use('/ai', aiRoutes);

module.exports = router;
