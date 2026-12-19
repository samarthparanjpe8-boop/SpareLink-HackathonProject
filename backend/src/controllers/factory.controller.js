const FactoryProfile = require('../models/FactoryProfile');
const SupplierProfile = require('../models/SupplierProfile');
const SavedSupplier = require('../models/SavedSupplier');
const User = require('../models/User');
const { assertValidIndustries, populateProfile } = require('../services/auth.service');
const { ROLES } = require('../constants/roles');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

const updateFactoryProfile = asyncHandler(async (req, res) => {
  if (!req.profile) {
    throw new AppError('Factory profile not found', 404, 'PROFILE_NOT_FOUND');
  }

  const updates = { ...req.body };
  const userUpdates = {};

  if (updates.contactName !== undefined) {
    userUpdates.name = updates.contactName;
    delete updates.contactName;
  }
  if (updates.contactPhone !== undefined) {
    userUpdates.phone = updates.contactPhone;
    delete updates.contactPhone;
  }

  if (Object.keys(userUpdates).length > 0 && req.user?._id) {
    await User.findByIdAndUpdate(req.user._id, { $set: userUpdates }, { runValidators: true });
  }

  if (updates.industries) {
    await assertValidIndustries(updates.industries);
  }

  if (updates.coordinates) {
    updates.location = {
      type: 'Point',
      coordinates: updates.coordinates,
    };
    delete updates.coordinates;
  }

  if (updates.procurementPreferences) {
    const currentPrefs = req.profile.procurementPreferences
      ? req.profile.procurementPreferences.toObject()
      : {};
    updates.procurementPreferences = {
      ...currentPrefs,
      ...updates.procurementPreferences,
    };
  }

  const updated =
    Object.keys(updates).length > 0
      ? await FactoryProfile.findByIdAndUpdate(
          req.profile._id,
          { $set: updates },
          { new: true, runValidators: true }
        )
      : await FactoryProfile.findById(req.profile._id);

  await populateProfile(ROLES.FACTORY, updated);

  res.status(200).json({
    success: true,
    data: updated,
  });
});

const getSavedSuppliers = asyncHandler(async (req, res) => {
  if (!req.profile) {
    throw new AppError('Factory profile not found', 404, 'PROFILE_NOT_FOUND');
  }

  const { page, limit, skip } = parsePagination(req.query, 20, 100);
  const filter = { factoryId: req.profile._id };

  const [total, records] = await Promise.all([
    SavedSupplier.countDocuments(filter),
    SavedSupplier.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({
        path: 'supplierId',
        populate: {
          path: 'industriesServed',
          select: 'name slug icon',
        },
      }),
  ]);

  const data = records
    .filter((item) => item.supplierId)
    .map((item) => ({
      _id: item._id,
      factoryId: item.factoryId,
      supplierId: item.supplierId._id,
      savedAt: item.createdAt,
      createdAt: item.createdAt,
      supplier: item.supplierId,
    }));

  res.status(200).json({
    success: true,
    pagination: buildPaginationMeta(total, page, limit),
    data,
  });
});

const saveSupplier = asyncHandler(async (req, res) => {
  if (!req.profile) {
    throw new AppError('Factory profile not found', 404, 'PROFILE_NOT_FOUND');
  }

  const { supplierId } = req.body;
  const supplier = await SupplierProfile.findById(supplierId);
  if (!supplier) {
    throw new AppError('Supplier profile not found', 404, 'SUPPLIER_NOT_FOUND');
  }

  const saved = await SavedSupplier.findOneAndUpdate(
    { factoryId: req.profile._id, supplierId },
    { $setOnInsert: { factoryId: req.profile._id, supplierId } },
    { upsert: true, new: true }
  ).populate({
    path: 'supplierId',
    populate: {
      path: 'industriesServed',
      select: 'name slug icon',
    },
  });

  res.status(201).json({
    success: true,
    data: {
      _id: saved._id,
      factoryId: saved.factoryId,
      supplierId: saved.supplierId._id,
      savedAt: saved.createdAt,
      createdAt: saved.createdAt,
      supplier: saved.supplierId,
    },
  });
});

const removeSavedSupplier = asyncHandler(async (req, res) => {
  if (!req.profile) {
    throw new AppError('Factory profile not found', 404, 'PROFILE_NOT_FOUND');
  }

  const supplierId = req.params.supplierId || req.body?.supplierId || req.query?.supplierId;
  if (!supplierId) {
    throw new AppError('supplierId is required', 400, 'VALIDATION_ERROR', {
      supplierId: 'supplierId is required',
    });
  }

  const deleted = await SavedSupplier.findOneAndDelete({
    factoryId: req.profile._id,
    supplierId,
  });

  if (!deleted) {
    throw new AppError('Saved supplier entry not found', 404, 'NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    message: 'Supplier removed from saved list',
    data: { supplierId },
  });
});

module.exports = {
  updateFactoryProfile,
  getSavedSuppliers,
  saveSupplier,
  removeSavedSupplier,
};
