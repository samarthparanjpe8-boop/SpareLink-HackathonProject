const mongoose = require('mongoose');
const SparePart = require('../models/SparePart');
const { assertValidIndustries } = require('./auth.service');
const { searchParts } = require('./search.service');
const { persistUploadedFiles } = require('../middlewares/upload.middleware');
const AppError = require('../utils/AppError');

async function createPart(supplierProfileId, payload, files = []) {
  await assertValidIndustries(payload.industryIds);

  const uploaded = await persistUploadedFiles(files, 'parts');
  const uploadedUrls = uploaded.map((item) => item.url);
  const images = [...(payload.images || []), ...uploadedUrls];

  const availabilityStatus = SparePart.computeAvailabilityStatus(
    payload.availableQuantity,
    payload.lowStockThreshold,
    payload.availabilityStatus
  );

  const part = await SparePart.create({
    ...payload,
    supplierId: supplierProfileId,
    images,
    availabilityStatus,
  });

  await part.populate([
    { path: 'industryIds', select: 'name slug icon' },
    {
      path: 'supplierId',
      select: 'businessName supplierType city state verificationStatus logoUrl',
    },
  ]);

  return part;
}

async function listParts(query) {
  return searchParts(query);
}

async function getPartById(partId) {
  const part = await SparePart.findById(partId)
    .populate('industryIds', 'name slug icon')
    .populate(
      'supplierId',
      'businessName supplierType city state address pinCode location verificationStatus logoUrl brandsSupported servicesOffered'
    );

  if (!part || !part.isActive) {
    throw new AppError('Spare part not found', 404, 'PART_NOT_FOUND');
  }

  return part;
}

async function assertPartOwnership(partId, supplierProfileId) {
  const part = await SparePart.findById(partId);
  if (!part) {
    throw new AppError('Spare part not found', 404, 'PART_NOT_FOUND');
  }

  if (!part.supplierId.equals(supplierProfileId)) {
    throw new AppError(
      'You do not have permission to modify this spare part',
      403,
      'FORBIDDEN'
    );
  }

  return part;
}

async function updatePart(partId, supplierProfileId, payload, files = []) {
  const part = await assertPartOwnership(partId, supplierProfileId);

  if (payload.industryIds) {
    await assertValidIndustries(payload.industryIds);
  }

  const uploaded = await persistUploadedFiles(files, 'parts');
  const uploadedUrls = uploaded.map((item) => item.url);

  const updates = { ...payload };
  if (uploadedUrls.length > 0) {
    const baseImages = Array.isArray(payload.images) ? payload.images : part.images;
    updates.images = [...baseImages, ...uploadedUrls];
  }

  const nextQuantity =
    updates.availableQuantity !== undefined ? updates.availableQuantity : part.availableQuantity;
  const nextThreshold =
    updates.lowStockThreshold !== undefined ? updates.lowStockThreshold : part.lowStockThreshold;
  const nextRequestedStatus =
    updates.availabilityStatus !== undefined ? updates.availabilityStatus : part.availabilityStatus;

  if (
    updates.availableQuantity !== undefined ||
    updates.lowStockThreshold !== undefined ||
    updates.availabilityStatus !== undefined
  ) {
    const baseStatus =
      updates.availabilityStatus !== undefined
        ? updates.availabilityStatus
        : part.availabilityStatus === 'made_to_order'
          ? 'made_to_order'
          : 'in_stock';
    updates.availabilityStatus = SparePart.computeAvailabilityStatus(
      nextQuantity,
      nextThreshold,
      baseStatus
    );
  } else {
    updates.availabilityStatus = nextRequestedStatus;
  }

  Object.assign(part, updates);
  await part.save();

  await part.populate([
    { path: 'industryIds', select: 'name slug icon' },
    {
      path: 'supplierId',
      select: 'businessName supplierType city state verificationStatus logoUrl',
    },
  ]);

  return part;
}

async function isPartReferencedInHistory(partId) {
  const objectId = new mongoose.Types.ObjectId(partId);
  const RequestModel = mongoose.models.SparePartRequest;
  const TransactionModel = mongoose.models.Transaction;

  const checks = [];

  if (RequestModel) {
    checks.push(RequestModel.exists({ sparePartId: objectId }));
  } else if (mongoose.connection.db) {
    checks.push(
      mongoose.connection.db
        .collection('sparepartrequests')
        .findOne({ sparePartId: objectId }, { projection: { _id: 1 } })
    );
  }

  if (TransactionModel) {
    checks.push(TransactionModel.exists({ sparePartId: objectId }));
  } else if (mongoose.connection.db) {
    checks.push(
      mongoose.connection.db
        .collection('transactions')
        .findOne({ sparePartId: objectId }, { projection: { _id: 1 } })
    );
  }

  const results = await Promise.all(checks);
  return results.some(Boolean);
}

async function deletePart(partId, supplierProfileId) {
  const part = await assertPartOwnership(partId, supplierProfileId);
  const referenced = await isPartReferencedInHistory(part._id);

  if (referenced) {
    part.isActive = false;
    await part.save();
    return {
      mode: 'soft',
      message: 'Spare part deactivated to preserve historical requests and transactions',
      partId: part._id,
    };
  }

  await SparePart.findByIdAndDelete(part._id);
  return {
    mode: 'hard',
    message: 'Spare part deleted permanently',
    partId: part._id,
  };
}

async function updatePartStock(partId, supplierProfileId, { availableQuantity, availabilityStatus }) {
  const part = await assertPartOwnership(partId, supplierProfileId);

  const requestedStatus =
    availabilityStatus !== undefined
      ? availabilityStatus
      : part.availabilityStatus === 'made_to_order'
        ? 'made_to_order'
        : 'in_stock';

  const nextStatus = SparePart.computeAvailabilityStatus(
    availableQuantity,
    part.lowStockThreshold,
    requestedStatus
  );

  part.availableQuantity = availableQuantity;
  part.availabilityStatus = nextStatus;
  await part.save();

  return part;
}

module.exports = {
  createPart,
  listParts,
  getPartById,
  updatePart,
  deletePart,
  updatePartStock,
};
