const SupplierProfile = require('../models/SupplierProfile');
const User = require('../models/User');
const classificationService = require('../services/classification.service');
const { assertValidIndustries, populateProfile } = require('../services/auth.service');
const { persistUploadedFile, persistUploadedFiles } = require('../middlewares/upload.middleware');
const { ROLES } = require('../constants/roles');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const listSuppliers = asyncHandler(async (req, res) => {
  const result = await classificationService.listSuppliers(req.query);
  res.status(200).json({
    success: true,
    pagination: result.pagination,
    data: result.data,
  });
});

const getSupplierById = asyncHandler(async (req, res) => {
  const result = await classificationService.getSupplierById(req.params.id, req.query);
  res.status(200).json({
    success: true,
    data: result,
  });
});

const getSupplierTypes = asyncHandler(async (_req, res) => {
  const types = classificationService.getSupplierTypes();
  res.status(200).json({
    success: true,
    data: types,
  });
});

const updateSupplierProfile = asyncHandler(async (req, res) => {
  if (!req.profile) {
    throw new AppError('Supplier profile not found', 404, 'PROFILE_NOT_FOUND');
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

  if (updates.industriesServed) {
    await assertValidIndustries(updates.industriesServed);
  }

  if (updates.coordinates) {
    updates.location = {
      type: 'Point',
      coordinates: updates.coordinates,
    };
    delete updates.coordinates;
  }

  if (req.files?.logo?.[0]) {
    const uploadedLogo = await persistUploadedFile(req.files.logo[0], 'supplier-logos');
    if (uploadedLogo?.url) {
      updates.logoUrl = uploadedLogo.url;
    }
  }

  if (
    Array.isArray(req.files?.verificationDocuments) &&
    req.files.verificationDocuments.length > 0
  ) {
    const uploadedDocs = await persistUploadedFiles(
      req.files.verificationDocuments,
      'supplier-docs'
    );
    const newDocs = req.files.verificationDocuments
      .map((file, idx) =>
        uploadedDocs[idx]?.url
          ? {
              label: file.originalname || `Document ${idx + 1}`,
              url: uploadedDocs[idx].url,
            }
          : null
      )
      .filter(Boolean);

    if (newDocs.length > 0) {
      updates.verificationDocuments = [
        ...(req.profile.verificationDocuments || []),
        ...newDocs,
      ];
      if (req.profile.verificationStatus === 'unverified') {
        updates.verificationStatus = 'pending';
      }
    }
  }

  if (Object.keys(updates).length === 0 && Object.keys(userUpdates).length === 0) {
    throw new AppError(
      'At least one field or file must be provided for profile update',
      400,
      'VALIDATION_ERROR'
    );
  }

  const updated =
    Object.keys(updates).length > 0
      ? await SupplierProfile.findByIdAndUpdate(
          req.profile._id,
          { $set: updates },
          { new: true, runValidators: true }
        )
      : await SupplierProfile.findById(req.profile._id);

  await populateProfile(ROLES.SUPPLIER, updated);

  res.status(200).json({
    success: true,
    data: updated,
  });
});

module.exports = {
  listSuppliers,
  getSupplierById,
  getSupplierTypes,
  updateSupplierProfile,
};
