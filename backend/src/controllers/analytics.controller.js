const analyticsService = require('../services/analytics.service');
const geoService = require('../services/geo.service');
const { asyncHandler } = require('../utils/part2Helpers');

const getFactoryAnalytics = asyncHandler(async (req, res) => {
  const data = await analyticsService.getFactoryAnalytics(req.profile._id);
  res.json({ success: true, data });
});

const getSupplierAnalytics = asyncHandler(async (req, res) => {
  const data = await analyticsService.getSupplierAnalytics(req.profile._id);
  res.json({ success: true, data });
});

const getNearbySuppliers = asyncHandler(async (req, res) => {
  const suppliers = await geoService.findNearbySuppliers({
    lat: req.query.lat,
    lng: req.query.lng,
    radiusKm: req.query.radiusKm,
    industryId: req.query.industryId,
    supplierType: req.query.supplierType,
    verifiedOnly: req.query.verifiedOnly === 'true',
    limit: req.query.limit,
  });
  res.json({ success: true, data: suppliers });
});

module.exports = {
  getFactoryAnalytics,
  getSupplierAnalytics,
  getNearbySuppliers,
};
