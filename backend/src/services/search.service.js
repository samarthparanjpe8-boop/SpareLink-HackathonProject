const mongoose = require('mongoose');
const SparePart = require('../models/SparePart');
const SupplierProfile = require('../models/SupplierProfile');
const { escapeRegex } = require('./classification.service');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

function buildPartMatchStage(query = {}) {
  const match = {};

  if (!query.includeInactive) {
    match.isActive = true;
  }

  if (query.industryId) {
    match.industryIds = new mongoose.Types.ObjectId(query.industryId);
  }

  if (query.supplierId) {
    match.supplierId = new mongoose.Types.ObjectId(query.supplierId);
  }

  if (query.componentCategory && String(query.componentCategory).trim()) {
    match.componentCategory = new RegExp(
      `^${escapeRegex(String(query.componentCategory).trim())}$`,
      'i'
    );
  }

  if (query.machinery && String(query.machinery).trim()) {
    match.machineryCategories = new RegExp(escapeRegex(String(query.machinery).trim()), 'i');
  }

  const brandFilter = query.brand || query.manufacturer;
  if (brandFilter && String(brandFilter).trim()) {
    match.manufacturer = new RegExp(`^${escapeRegex(String(brandFilter).trim())}$`, 'i');
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    match.price = {};
    if (query.minPrice !== undefined && Number.isFinite(Number(query.minPrice))) {
      match.price.$gte = Number(query.minPrice);
    }
    if (query.maxPrice !== undefined && Number.isFinite(Number(query.maxPrice))) {
      match.price.$lte = Number(query.maxPrice);
    }
  }

  if (query.availabilityStatus) {
    match.availabilityStatus = query.availabilityStatus;
  }

  if (query.condition) {
    match.condition = query.condition;
  }

  if (query.q && String(query.q).trim()) {
    const terms = String(query.q)
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    if (terms.length > 0) {
      match.$and = terms.map((term) => {
        const regex = new RegExp(escapeRegex(term), 'i');
        return {
          $or: [
            { name: regex },
            { partNumber: regex },
            { manufacturer: regex },
            { description: regex },
            { componentCategory: regex },
            { machineryCategories: regex },
          ],
        };
      });
    }
  }

  return match;
}

async function resolveGeoSupplierDistanceMap(lat, lng, radiusKm) {
  const geoNearStage = {
    near: { type: 'Point', coordinates: [lng, lat] },
    distanceField: 'distanceKm',
    distanceMultiplier: 0.001,
    spherical: true,
  };

  if (Number.isFinite(radiusKm) && radiusKm > 0) {
    geoNearStage.maxDistance = radiusKm * 1000;
  }

  const nearbySuppliers = await SupplierProfile.aggregate([
    { $geoNear: geoNearStage },
    { $project: { _id: 1, distanceKm: 1 } },
  ]);

  const distanceMap = new Map();
  for (const item of nearbySuppliers) {
    distanceMap.set(item._id.toString(), Math.round(item.distanceKm * 100) / 100);
  }
  return distanceMap;
}

function buildPartSortStage(sort, hasQuery, hasGeo) {
  switch (sort) {
    case 'price_asc':
      return { price: 1, createdAt: -1 };
    case 'price_desc':
      return { price: -1, createdAt: -1 };
    case 'distance':
      return hasGeo ? { distanceKm: 1, createdAt: -1 } : { createdAt: -1 };
    case 'relevance':
      return hasQuery
        ? { relevanceScore: -1, createdAt: -1 }
        : { createdAt: -1 };
    case 'newest':
    default:
      return hasQuery ? { relevanceScore: -1, createdAt: -1 } : { createdAt: -1 };
  }
}

async function searchParts(query = {}) {
  const { page, limit, skip } = parsePagination(query, 12, 100);
  const partMatch = buildPartMatchStage(query);

  const lat = query.lat !== undefined ? Number(query.lat) : undefined;
  const lng = query.lng !== undefined ? Number(query.lng) : undefined;
  const radiusKm = query.radiusKm !== undefined ? Number(query.radiusKm) : undefined;
  const hasGeo = Number.isFinite(lat) && Number.isFinite(lng);

  let geoDistanceMap = null;
  if (hasGeo) {
    geoDistanceMap = await resolveGeoSupplierDistanceMap(lat, lng, radiusKm);
    const nearbyIds = Array.from(geoDistanceMap.keys()).map(
      (id) => new mongoose.Types.ObjectId(id)
    );
    if (partMatch.supplierId) {
      if (!geoDistanceMap.has(partMatch.supplierId.toString())) {
        return {
          pagination: buildPaginationMeta(0, page, limit),
          facets: { categories: [], brands: [] },
          data: [],
        };
      }
    } else {
      partMatch.supplierId = { $in: nearbyIds };
    }
  }

  const pipeline = [{ $match: partMatch }];

  pipeline.push(
    {
      $lookup: {
        from: 'supplierprofiles',
        localField: 'supplierId',
        foreignField: '_id',
        as: 'supplierDoc',
      },
    },
    { $unwind: '$supplierDoc' }
  );

  const supplierFilter = {};
  if (query.supplierType) {
    supplierFilter['supplierDoc.supplierType'] = query.supplierType;
  }
  if (query.city && String(query.city).trim()) {
    supplierFilter['supplierDoc.city'] = new RegExp(escapeRegex(String(query.city).trim()), 'i');
  }
  if (query.state && String(query.state).trim()) {
    supplierFilter['supplierDoc.state'] = new RegExp(escapeRegex(String(query.state).trim()), 'i');
  }
  if (query.verifiedOnly === true || String(query.verifiedOnly).toLowerCase() === 'true') {
    supplierFilter['supplierDoc.verificationStatus'] = 'verified';
  }

  if (Object.keys(supplierFilter).length > 0) {
    pipeline.push({ $match: supplierFilter });
  }

  const searchPhrase = query.q && String(query.q).trim() ? String(query.q).trim() : '';
  const hasQuery = Boolean(searchPhrase);

  if (hasQuery) {
    const phraseRegex = escapeRegex(searchPhrase);
    pipeline.push({
      $addFields: {
        relevanceScore: {
          $add: [
            {
              $cond: [
                { $regexMatch: { input: '$partNumber', regex: phraseRegex, options: 'i' } },
                10,
                0,
              ],
            },
            {
              $cond: [{ $regexMatch: { input: '$name', regex: phraseRegex, options: 'i' } }, 6, 0],
            },
            {
              $cond: [
                { $regexMatch: { input: '$manufacturer', regex: phraseRegex, options: 'i' } },
                4,
                0,
              ],
            },
            {
              $cond: [
                { $regexMatch: { input: '$componentCategory', regex: phraseRegex, options: 'i' } },
                3,
                0,
              ],
            },
          ],
        },
      },
    });
  }

  if (hasGeo && geoDistanceMap) {
    const distanceBranches = Array.from(geoDistanceMap.entries()).map(([id, dist]) => ({
      case: { $eq: ['$supplierId', new mongoose.Types.ObjectId(id)] },
      then: dist,
    }));

    pipeline.push({
      $addFields: {
        distanceKm:
          distanceBranches.length > 0
            ? { $switch: { branches: distanceBranches, default: null } }
            : null,
      },
    });
  }

  const sortStage = buildPartSortStage(query.sort, hasQuery, hasGeo);

  pipeline.push({
    $facet: {
      metadata: [{ $count: 'total' }],
      categories: [
        { $group: { _id: '$componentCategory', count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $project: { _id: 0, value: '$_id', count: 1 } },
      ],
      brands: [
        { $group: { _id: '$manufacturer', count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $project: { _id: 0, value: '$_id', count: 1 } },
      ],
      data: [
        { $sort: sortStage },
        { $skip: skip },
        { $limit: limit },
        {
          $lookup: {
            from: 'industries',
            localField: 'industryIds',
            foreignField: '_id',
            as: 'industryIds',
            pipeline: [{ $project: { name: 1, slug: 1, icon: 1 } }],
          },
        },
        {
          $addFields: {
            supplier: {
              _id: '$supplierDoc._id',
              businessName: '$supplierDoc.businessName',
              supplierType: '$supplierDoc.supplierType',
              city: '$supplierDoc.city',
              state: '$supplierDoc.state',
              verificationStatus: '$supplierDoc.verificationStatus',
              logoUrl: '$supplierDoc.logoUrl',
            },
          },
        },
        {
          $project: {
            supplierDoc: 0,
            relevanceScore: 0,
            __v: 0,
          },
        },
      ],
    },
  });

  const [result] = await SparePart.aggregate(pipeline);
  const total = result?.metadata?.[0]?.total || 0;

  return {
    pagination: buildPaginationMeta(total, page, limit),
    facets: {
      categories: result?.categories || [],
      brands: result?.brands || [],
    },
    data: result?.data || [],
  };
}

module.exports = {
  searchParts,
};
