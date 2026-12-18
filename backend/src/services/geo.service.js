const mongoose = require('mongoose');
const { Part2Error } = require('../utils/part2Helpers');

function validateCoordinates(lat, lng) {
  if (
    typeof lat !== 'number' ||
    typeof lng !== 'number' ||
    Number.isNaN(lat) ||
    Number.isNaN(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    throw new Part2Error('Valid latitude (-90..90) and longitude (-180..180) are required.', 400, 'INVALID_COORDINATES');
  }
}

/**
 * Builds a MongoDB $geoNear stage for 2dsphere-indexed collections (SupplierProfile / FactoryProfile).
 * Reusable by Part 1's supplier/part search services as well as Part 2's chatbot and geo endpoints.
 */
function buildGeoNearStage({ lat, lng, radiusKm = 100, query = {}, distanceField = 'distanceKm' }) {
  validateCoordinates(lat, lng);
  const safeRadiusKm = Math.min(2000, Math.max(1, Number(radiusKm) || 100));

  return {
    $geoNear: {
      near: {
        type: 'Point',
        coordinates: [lng, lat],
      },
      distanceField,
      maxDistance: safeRadiusKm * 1000,
      distanceMultiplier: 0.001,
      spherical: true,
      ...(Object.keys(query).length > 0 ? { query } : {}),
    },
  };
}

/**
 * Finds nearby suppliers using MongoDB $geoNear on SupplierProfile.location (2dsphere).
 * Never invents coordinates; only returns suppliers with persisted GeoJSON coordinates.
 */
async function findNearbySuppliers({
  lat,
  lng,
  radiusKm = 100,
  industryId,
  supplierType,
  verifiedOnly = false,
  limit = 20,
}) {
  const SupplierProfile = mongoose.model('SupplierProfile');
  const matchQuery = {};

  if (industryId) {
    matchQuery.industriesServed = new mongoose.Types.ObjectId(industryId);
  }
  if (supplierType) {
    matchQuery.supplierType = supplierType;
  }
  if (verifiedOnly) {
    matchQuery.verificationStatus = 'verified';
  }

  const pipeline = [
    buildGeoNearStage({ lat, lng, radiusKm, query: matchQuery }),
    { $limit: Math.min(50, Math.max(1, Number(limit) || 20)) },
    {
      $project: {
        businessName: 1,
        supplierType: 1,
        industriesServed: 1,
        componentCategories: 1,
        brandsSupported: 1,
        servicesOffered: 1,
        city: 1,
        state: 1,
        verificationStatus: 1,
        location: 1,
        distanceKm: { $round: ['$distanceKm', 2] },
      },
    },
  ];

  return SupplierProfile.aggregate(pipeline);
}

function calculateHaversineDistanceKm(coordsA, coordsB) {
  if (!Array.isArray(coordsA) || !Array.isArray(coordsB) || coordsA.length < 2 || coordsB.length < 2) {
    return null;
  }
  const [lng1, lat1] = coordsA;
  const [lng2, lat2] = coordsB;
  validateCoordinates(lat1, lng1);
  validateCoordinates(lat2, lng2);

  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

module.exports = {
  validateCoordinates,
  buildGeoNearStage,
  findNearbySuppliers,
  calculateHaversineDistanceKm,
};
