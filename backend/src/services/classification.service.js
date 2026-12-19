const mongoose = require('mongoose');
const Industry = require('../models/Industry');
const SupplierProfile = require('../models/SupplierProfile');
const SparePart = require('../models/SparePart');
const { SUPPLIER_TYPE_METADATA } = require('../constants/supplierTypes');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const AppError = require('../utils/AppError');

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function listIndustries({ search } = {}) {
  const filter = { isActive: true };

  if (search && String(search).trim()) {
    const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [
      { name: regex },
      { slug: regex },
      { description: regex },
      { subcategories: regex },
      { relevantMachinery: regex },
      { componentCategories: regex },
    ];
  }

  return Industry.find(filter).sort({ name: 1 });
}

async function findIndustryByIdOrSlug(idOrSlug) {
  const key = String(idOrSlug || '').trim();
  if (!key) {
    throw new AppError('Industry identifier is required', 400, 'INVALID_ID');
  }

  const query = OBJECT_ID_REGEX.test(key)
    ? { _id: key, isActive: true }
    : { slug: key.toLowerCase(), isActive: true };

  const industry = await Industry.findOne(query);
  if (!industry) {
    throw new AppError('Industry not found', 404, 'INDUSTRY_NOT_FOUND');
  }
  return industry;
}

async function getIndustryById(idOrSlug) {
  const industry = await findIndustryByIdOrSlug(idOrSlug);

  const [supplierCount, partCount] = await Promise.all([
    SupplierProfile.countDocuments({ industriesServed: industry._id }),
    SparePart.countDocuments({ industryIds: industry._id, isActive: true }),
  ]);

  return {
    ...industry.toJSON(),
    counts: {
      suppliers: supplierCount,
      parts: partCount,
    },
  };
}

async function getIndustryCategories(idOrSlug) {
  const industry = await findIndustryByIdOrSlug(idOrSlug);
  return {
    _id: industry._id,
    name: industry.name,
    slug: industry.slug,
    subcategories: industry.subcategories,
    relevantMachinery: industry.relevantMachinery,
    componentCategories: industry.componentCategories,
  };
}

async function getPlatformStats() {
  const TransactionModel = mongoose.models.Transaction;
  const FactoryModel = mongoose.models.FactoryProfile;

  const [
    industriesCount,
    suppliersCount,
    verifiedSuppliersCount,
    partsCount,
    transactionsCount,
    factoriesCount,
    supplierCities,
  ] = await Promise.all([
    Industry.countDocuments({ isActive: true }),
    SupplierProfile.countDocuments(),
    SupplierProfile.countDocuments({ verificationStatus: 'verified' }),
    SparePart.countDocuments({ isActive: true }),
    TransactionModel
      ? TransactionModel.countDocuments({
          transactionStatus: { $in: ['confirmed', 'processing', 'completed'] },
        })
      : Promise.resolve(0),
    FactoryModel ? FactoryModel.countDocuments() : Promise.resolve(0),
    SupplierProfile.distinct('city'),
  ]);

  return {
    industries: industriesCount,
    suppliers: suppliersCount,
    activeParts: partsCount,
    confirmedTransactions: transactionsCount,
    totalIndustries: industriesCount,
    totalSuppliers: suppliersCount,
    verifiedSuppliers: verifiedSuppliersCount,
    totalActiveParts: partsCount,
    totalConfirmedTransactions: transactionsCount,
    totalCities: supplierCities.filter(Boolean).length,
    totalFactories: factoriesCount,
  };
}

function getSupplierTypes() {
  return SUPPLIER_TYPE_METADATA;
}

function buildSupplierFilter(query = {}) {
  const filter = {};

  if (query.industryId) {
    filter.industriesServed = new mongoose.Types.ObjectId(query.industryId);
  }

  if (query.supplierType) {
    filter.supplierType = query.supplierType;
  }

  if (query.category && String(query.category).trim()) {
    filter.componentCategories = new RegExp(`^${escapeRegex(String(query.category).trim())}$`, 'i');
  }

  if (query.brand && String(query.brand).trim()) {
    filter.brandsSupported = new RegExp(`^${escapeRegex(String(query.brand).trim())}$`, 'i');
  }

  if (query.city && String(query.city).trim()) {
    filter.city = new RegExp(escapeRegex(String(query.city).trim()), 'i');
  }

  if (query.state && String(query.state).trim()) {
    filter.state = new RegExp(escapeRegex(String(query.state).trim()), 'i');
  }

  if (query.verified !== undefined) {
    const isVerified = query.verified === true || String(query.verified).toLowerCase() === 'true';
    filter.verificationStatus = isVerified ? 'verified' : { $ne: 'verified' };
  }

  if (query.search && String(query.search).trim()) {
    const regex = new RegExp(escapeRegex(String(query.search).trim()), 'i');
    filter.$or = [
      { businessName: regex },
      { description: regex },
      { machinerySupported: regex },
      { componentCategories: regex },
      { brandsSupported: regex },
      { city: regex },
      { state: regex },
    ];
  }

  return filter;
}

function resolveSupplierSort(sortParam, hasGeo) {
  switch (sortParam) {
    case 'alphabetical':
      return { businessName: 1 };
    case 'newest':
      return { createdAt: -1 };
    case 'distance':
      return hasGeo ? { distanceKm: 1 } : { createdAt: -1 };
    case 'verified_first':
    default:
      return hasGeo
        ? { distanceKm: 1, verificationPriority: -1, createdAt: -1 }
        : { verificationPriority: -1, createdAt: -1 };
  }
}

async function listSuppliers(query = {}) {
  const { page, limit, skip } = parsePagination(query, 12, 100);
  const filter = buildSupplierFilter(query);

  const lat = query.lat !== undefined ? Number(query.lat) : undefined;
  const lng = query.lng !== undefined ? Number(query.lng) : undefined;
  const radiusKm = query.radiusKm !== undefined ? Number(query.radiusKm) : undefined;
  const hasGeo = Number.isFinite(lat) && Number.isFinite(lng);

  const pipeline = [];

  if (hasGeo) {
    const geoNearStage = {
      near: { type: 'Point', coordinates: [lng, lat] },
      distanceField: 'distanceKm',
      distanceMultiplier: 0.001,
      spherical: true,
      query: filter,
    };
    if (Number.isFinite(radiusKm) && radiusKm > 0) {
      geoNearStage.maxDistance = radiusKm * 1000;
    }
    pipeline.push({ $geoNear: geoNearStage });
  } else if (Object.keys(filter).length > 0) {
    pipeline.push({ $match: filter });
  }

  pipeline.push(
    {
      $addFields: {
        verificationPriority: {
          $cond: [{ $eq: ['$verificationStatus', 'verified'] }, 1, 0],
        },
        ...(hasGeo ? { distanceKm: { $round: ['$distanceKm', 2] } } : {}),
      },
    },
    { $sort: resolveSupplierSort(query.sort, hasGeo) },
    {
      $facet: {
        metadata: [{ $count: 'total' }],
        data: [
          { $skip: skip },
          { $limit: limit },
          {
            $lookup: {
              from: 'industries',
              localField: 'industriesServed',
              foreignField: '_id',
              as: 'industriesServed',
              pipeline: [{ $project: { name: 1, slug: 1, icon: 1 } }],
            },
          },
          {
            $project: {
              verificationPriority: 0,
              __v: 0,
            },
          },
        ],
      },
    }
  );

  const [result] = await SupplierProfile.aggregate(pipeline);
  const total = result?.metadata?.[0]?.total || 0;
  const data = result?.data || [];

  return {
    pagination: buildPaginationMeta(total, page, limit),
    data,
  };
}

async function getSupplierById(supplierId, query = {}) {
  const supplier = await SupplierProfile.findById(supplierId)
    .populate('industriesServed', 'name slug icon')
    .populate('userId', 'name email phone');

  if (!supplier) {
    throw new AppError('Supplier not found', 404, 'SUPPLIER_NOT_FOUND');
  }

  const { page, limit, skip } = parsePagination(query, 12, 100);
  const partFilter = { supplierId: supplier._id, isActive: true };

  const [totalParts, parts] = await Promise.all([
    SparePart.countDocuments(partFilter),
    SparePart.find(partFilter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('industryIds', 'name slug icon'),
  ]);

  return {
    supplier: supplier.toJSON(),
    parts,
    partsPagination: buildPaginationMeta(totalParts, page, limit),
  };
}

/**
 * Scores and ranks suppliers for a factory profile using industry, machinery,
 * component category, and verification overlap.
 */
async function matchSuppliersForFactory(factoryProfile, { limit = 10 } = {}) {
  if (!factoryProfile) return [];

  const factoryIndustryIds = (factoryProfile.industries || []).map((id) =>
    id._id ? id._id.toString() : id.toString()
  );
  const factoryMachinery = new Set(
    (factoryProfile.machinery || []).map((m) => String(m).toLowerCase())
  );

  const candidates = await SupplierProfile.find({
    industriesServed: { $in: factoryIndustryIds },
  }).populate('industriesServed', 'name slug icon');

  const scored = candidates.map((supplier) => {
    const supplierIndustryIds = (supplier.industriesServed || []).map((ind) =>
      ind._id ? ind._id.toString() : ind.toString()
    );
    const industryOverlap = supplierIndustryIds.filter((id) =>
      factoryIndustryIds.includes(id)
    ).length;

    const machineryOverlap = (supplier.machinerySupported || []).filter((m) =>
      factoryMachinery.has(String(m).toLowerCase())
    ).length;

    const verificationBoost = supplier.verificationStatus === 'verified' ? 2 : 0;
    const score = industryOverlap * 5 + machineryOverlap * 2 + verificationBoost;

    return {
      supplier: supplier.toJSON(),
      matchScore: score,
    };
  });

  scored.sort((a, b) => b.matchScore - a.matchScore);
  return scored.slice(0, limit);
}

module.exports = {
  escapeRegex,
  listIndustries,
  findIndustryByIdOrSlug,
  getIndustryById,
  getIndustryCategories,
  getPlatformStats,
  getSupplierTypes,
  listSuppliers,
  getSupplierById,
  matchSuppliersForFactory,
};
