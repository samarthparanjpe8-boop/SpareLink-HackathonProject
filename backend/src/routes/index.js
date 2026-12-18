const express = require('express');
const env = require('../config/env');
const { getDbStatus } = require('../config/db');
const supplierController = require('../controllers/supplier.controller');

const authRoutes = require('./auth.routes');
const industryRoutes = require('./industry.routes');
const supplierRoutes = require('./supplier.routes');
const factoryRoutes = require('./factory.routes');
const partRoutes = require('./part.routes');
const searchRoutes = require('./search.routes');
const part2Routes = require('./part2.routes');

const router = express.Router();

router.get('/health', (_req, res) => {
  const db = getDbStatus();
  const statusCode = db === 'connected' ? 200 : 503;

  res.status(statusCode).json({
    status: db === 'connected' ? 'ok' : 'degraded',
    db,
    aiConfigured: env.isAiConfigured,
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/industries', industryRoutes);
router.get('/supplier-types', supplierController.getSupplierTypes);
router.use('/suppliers', supplierRoutes);
router.use('/factories', factoryRoutes);
router.use('/parts', partRoutes);
router.use('/search', searchRoutes);
router.use('/', part2Routes);

module.exports = router;
