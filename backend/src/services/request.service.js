const mongoose = require('mongoose');
const SparePartRequest = require('../models/SparePartRequest');
const Transaction = require('../models/Transaction');
const {
  REQUEST_STATUSES,
  TRANSACTION_STATUSES,
  ALLOWED_SUPPLIER_STATUS_TRANSITIONS,
  NOTIFICATION_TYPES,
} = require('../constants/statuses');
const { Part2Error, parsePagination, generateReferenceCode } = require('../utils/part2Helpers');
const { createNotification } = require('./notification.service');

async function createRequest({ user, factoryProfile, payload }) {
  const SparePart = mongoose.model('SparePart');
  const SupplierProfile = mongoose.model('SupplierProfile');

  const part = await SparePart.findById(payload.sparePartId).lean();
  if (!part || part.isActive === false) {
    throw new Part2Error('Requested spare part not found or inactive.', 404, 'PART_NOT_FOUND');
  }

  if (part.minimumOrderQuantity && payload.quantity < part.minimumOrderQuantity) {
    throw new Part2Error(
      `Quantity must be at least the minimum order quantity (${part.minimumOrderQuantity}).`,
      400,
      'BELOW_MOQ'
    );
  }

  let resolvedIndustryId = payload.industryId;
  if (resolvedIndustryId) {
    const validForPart = (part.industryIds || []).some(
      (id) => String(id) === String(resolvedIndustryId)
    );
    if (!validForPart) {
      throw new Part2Error(
        'Selected industry is not associated with this spare part.',
        400,
        'INDUSTRY_MISMATCH'
      );
    }
  } else {
    resolvedIndustryId = part.industryIds?.[0];
  }

  if (!resolvedIndustryId) {
    throw new Part2Error('Spare part does not have an associated industry.', 400, 'INDUSTRY_REQUIRED');
  }

  const requestDoc = await SparePartRequest.create({
    requestId: generateReferenceCode('REQ'),
    factoryId: factoryProfile._id,
    supplierId: part.supplierId,
    sparePartId: part._id,
    industryId: resolvedIndustryId,
    quantity: payload.quantity,
    targetPrice: payload.targetPrice,
    deliveryLocation: payload.deliveryLocation,
    requiredDeliveryDate: payload.requiredDeliveryDate,
    additionalRequirements: payload.additionalRequirements,
    status: REQUEST_STATUSES.PENDING,
    statusHistory: [
      {
        status: REQUEST_STATUSES.PENDING,
        changedBy: user._id,
        note: 'Procurement request submitted by factory',
      },
    ],
  });

  const supplierProfile = await SupplierProfile.findById(part.supplierId).select('userId businessName').lean();
  if (supplierProfile?.userId) {
    await createNotification({
      userId: supplierProfile.userId,
      type: NOTIFICATION_TYPES.REQUEST_NEW,
      title: 'New Spare Part Request',
      message: `${factoryProfile.companyName || 'A factory'} requested ${payload.quantity}x ${part.name}.`,
      link: `/supplier/requests`,
    });
  }

  return requestDoc;
}

async function listRequests({ scopeField, profileId, query }) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { [scopeField]: profileId };
  if (query.status) filter.status = query.status;
  if (query.industryId) filter.industryId = query.industryId;

  const [items, total] = await Promise.all([
    SparePartRequest.find(filter)
      .populate('factoryId', 'companyName city state')
      .populate('supplierId', 'businessName supplierType city state verificationStatus')
      .populate('sparePartId', 'name partNumber componentCategory manufacturer price condition images')
      .populate('industryId', 'name slug')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    SparePartRequest.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

async function getRequestById({ requestId, role, profileId }) {
  const reqDoc = await SparePartRequest.findById(requestId)
    .populate('factoryId', 'companyName city state address')
    .populate('supplierId', 'businessName supplierType city state verificationStatus')
    .populate('sparePartId', 'name partNumber componentCategory manufacturer price availableQuantity condition')
    .populate('industryId', 'name slug')
    .lean();

  if (!reqDoc) {
    throw new Part2Error('Spare part request not found.', 404, 'REQUEST_NOT_FOUND');
  }

  const isOwnerFactory = role === 'factory' && String(reqDoc.factoryId?._id || reqDoc.factoryId) === String(profileId);
  const isOwnerSupplier = role === 'supplier' && String(reqDoc.supplierId?._id || reqDoc.supplierId) === String(profileId);
  if (!isOwnerFactory && !isOwnerSupplier && role !== 'admin') {
    throw new Part2Error('You are not authorised to view this request.', 403, 'FORBIDDEN');
  }

  return reqDoc;
}

/**
 * Accepts a pending/quoted request and atomically creates exactly one confirmed
 * procurement Transaction record. Uses an atomic status transition guard plus
 * unique requestId constraint on Transaction so concurrent accepts cannot duplicate.
 */
async function acceptRequest({ requestId, user, supplierProfile, payload = {} }) {
  const SparePart = mongoose.model('SparePart');
  const FactoryProfile = mongoose.model('FactoryProfile');

  const existing = await SparePartRequest.findById(requestId);
  if (!existing) {
    throw new Part2Error('Spare part request not found.', 404, 'REQUEST_NOT_FOUND');
  }

  if (String(existing.supplierId) !== String(supplierProfile._id)) {
    throw new Part2Error('Only the assigned supplier can accept this request.', 403, 'FORBIDDEN');
  }

  if (![REQUEST_STATUSES.PENDING, REQUEST_STATUSES.QUOTED].includes(existing.status)) {
    throw new Part2Error(
      `Cannot accept request in '${existing.status}' status.`,
      409,
      'INVALID_STATUS_TRANSITION'
    );
  }

  const part = await SparePart.findById(existing.sparePartId);
  if (!part) {
    throw new Part2Error('Associated spare part not found.', 404, 'PART_NOT_FOUND');
  }

  const effectiveQuotedPrice =
    payload.quotedPrice !== undefined ? payload.quotedPrice : existing.quotedPrice;
  const unitPrice = effectiveQuotedPrice ?? existing.targetPrice ?? part.price;
  const totalAmount = Number((unitPrice * existing.quantity).toFixed(2));

  const updatedRequest = await SparePartRequest.findOneAndUpdate(
    {
      _id: existing._id,
      supplierId: supplierProfile._id,
      status: { $in: [REQUEST_STATUSES.PENDING, REQUEST_STATUSES.QUOTED] },
    },
    {
      $set: {
        status: REQUEST_STATUSES.ACCEPTED,
        ...(effectiveQuotedPrice !== undefined ? { quotedPrice: effectiveQuotedPrice } : {}),
      },
      $push: {
        statusHistory: {
          status: REQUEST_STATUSES.ACCEPTED,
          changedBy: user._id,
          note: payload.note || 'Request accepted by supplier; procurement confirmed.',
          changedAt: new Date(),
        },
      },
    },
    { new: true }
  );

  if (!updatedRequest) {
    throw new Part2Error('Request was already processed.', 409, 'REQUEST_CONFLICT');
  }

  let transaction;
  try {
    transaction = await Transaction.create({
      transactionId: generateReferenceCode('TXN'),
      requestId: updatedRequest._id,
      factoryId: updatedRequest.factoryId,
      supplierId: updatedRequest.supplierId,
      sparePartId: updatedRequest.sparePartId,
      industryId: updatedRequest.industryId,
      componentCategory: part.componentCategory || 'Uncategorised',
      quantity: updatedRequest.quantity,
      unitPrice,
      totalAmount,
      transactionDate: new Date(),
      transactionStatus: TRANSACTION_STATUSES.CONFIRMED,
      paymentStatus: 'not_implemented',
      deliveryStatus: 'not_implemented',
    });
  } catch (err) {
    if (err?.code === 11000) {
      throw new Part2Error('Transaction already exists for this request.', 409, 'DUPLICATE_TRANSACTION');
    }
    throw err;
  }

  // Decrement stock if sufficient on-hand quantity exists
  if (typeof part.availableQuantity === 'number' && part.availableQuantity >= updatedRequest.quantity) {
    const newQty = part.availableQuantity - updatedRequest.quantity;
    const threshold = typeof part.lowStockThreshold === 'number' ? part.lowStockThreshold : 5;
    let newAvailability = part.availabilityStatus;
    if (part.availabilityStatus !== 'made_to_order') {
      if (newQty === 0) newAvailability = 'out_of_stock';
      else if (newQty <= threshold) newAvailability = 'low_stock';
      else newAvailability = 'in_stock';
    }
    await SparePart.updateOne(
      { _id: part._id },
      { $set: { availableQuantity: newQty, availabilityStatus: newAvailability } }
    );
  }

  const factoryProfile = await FactoryProfile.findById(updatedRequest.factoryId).select('userId').lean();
  if (factoryProfile?.userId) {
    await createNotification({
      userId: factoryProfile.userId,
      type: NOTIFICATION_TYPES.REQUEST_ACCEPTED,
      title: 'Procurement Request Accepted',
      message: `${supplierProfile.businessName || 'Supplier'} accepted request ${updatedRequest.requestId} (${part.name}).`,
      link: `/factory/requests`,
    });
  }

  return { request: updatedRequest, transaction };
}

async function rejectRequest({ requestId, user, supplierProfile, rejectionReason }) {
  const FactoryProfile = mongoose.model('FactoryProfile');

  const existing = await SparePartRequest.findById(requestId);
  if (!existing) {
    throw new Part2Error('Spare part request not found.', 404, 'REQUEST_NOT_FOUND');
  }
  if (String(existing.supplierId) !== String(supplierProfile._id)) {
    throw new Part2Error('Only the assigned supplier can reject this request.', 403, 'FORBIDDEN');
  }
  if (![REQUEST_STATUSES.PENDING, REQUEST_STATUSES.QUOTED].includes(existing.status)) {
    throw new Part2Error(
      `Cannot reject request in '${existing.status}' status.`,
      409,
      'INVALID_STATUS_TRANSITION'
    );
  }

  const updated = await SparePartRequest.findOneAndUpdate(
    {
      _id: existing._id,
      status: { $in: [REQUEST_STATUSES.PENDING, REQUEST_STATUSES.QUOTED] },
    },
    {
      $set: {
        status: REQUEST_STATUSES.REJECTED,
        rejectionReason,
      },
      $push: {
        statusHistory: {
          status: REQUEST_STATUSES.REJECTED,
          changedBy: user._id,
          note: rejectionReason,
          changedAt: new Date(),
        },
      },
    },
    { new: true }
  );

  const factoryProfile = await FactoryProfile.findById(updated.factoryId).select('userId').lean();
  if (factoryProfile?.userId) {
    await createNotification({
      userId: factoryProfile.userId,
      type: NOTIFICATION_TYPES.REQUEST_REJECTED,
      title: 'Procurement Request Rejected',
      message: `Request ${updated.requestId} was rejected: ${rejectionReason}`,
      link: `/factory/requests`,
    });
  }

  return updated;
}

async function updateRequestStatus({ requestId, user, supplierProfile, status, quotedPrice, note }) {
  const FactoryProfile = mongoose.model('FactoryProfile');

  const existing = await SparePartRequest.findById(requestId);
  if (!existing) {
    throw new Part2Error('Spare part request not found.', 404, 'REQUEST_NOT_FOUND');
  }
  if (String(existing.supplierId) !== String(supplierProfile._id)) {
    throw new Part2Error('Only the assigned supplier can update request status.', 403, 'FORBIDDEN');
  }

  const allowedNext = ALLOWED_SUPPLIER_STATUS_TRANSITIONS[existing.status] || [];
  if (!allowedNext.includes(status)) {
    throw new Part2Error(
      `Invalid status transition from '${existing.status}' to '${status}'.`,
      409,
      'INVALID_STATUS_TRANSITION'
    );
  }

  if (status === REQUEST_STATUSES.QUOTED && quotedPrice === undefined) {
    throw new Part2Error('quotedPrice is required when submitting a quotation.', 400, 'QUOTED_PRICE_REQUIRED');
  }

  const updateFields = { status };
  if (quotedPrice !== undefined) updateFields.quotedPrice = quotedPrice;

  const updated = await SparePartRequest.findByIdAndUpdate(
    existing._id,
    {
      $set: updateFields,
      $push: {
        statusHistory: {
          status,
          changedBy: user._id,
          note: note || `Status updated to ${status}`,
          changedAt: new Date(),
        },
      },
    },
    { new: true }
  );

  // Sync confirmed transaction status when moving through fulfilment stages
  if (status === REQUEST_STATUSES.PROCESSING || status === REQUEST_STATUSES.COMPLETED) {
    await Transaction.updateOne(
      { requestId: updated._id },
      { $set: { transactionStatus: status } }
    );
  }

  const factoryProfile = await FactoryProfile.findById(updated.factoryId).select('userId').lean();
  if (factoryProfile?.userId) {
    await createNotification({
      userId: factoryProfile.userId,
      type:
        status === REQUEST_STATUSES.QUOTED
          ? NOTIFICATION_TYPES.REQUEST_QUOTED
          : NOTIFICATION_TYPES.REQUEST_STATUS,
      title: status === REQUEST_STATUSES.QUOTED ? 'Quotation Received' : 'Request Status Updated',
      message:
        status === REQUEST_STATUSES.QUOTED
          ? `Supplier submitted a quotation of ${quotedPrice} for request ${updated.requestId}.`
          : `Request ${updated.requestId} is now ${status}.`,
      link: `/factory/requests`,
    });
  }

  return updated;
}

async function cancelRequest({ requestId, user, factoryProfile, note }) {
  const SupplierProfile = mongoose.model('SupplierProfile');

  const existing = await SparePartRequest.findById(requestId);
  if (!existing) {
    throw new Part2Error('Spare part request not found.', 404, 'REQUEST_NOT_FOUND');
  }
  if (String(existing.factoryId) !== String(factoryProfile._id)) {
    throw new Part2Error('Only the requesting factory can cancel this request.', 403, 'FORBIDDEN');
  }
  if (![REQUEST_STATUSES.PENDING, REQUEST_STATUSES.QUOTED].includes(existing.status)) {
    throw new Part2Error(
      `Cannot cancel request in '${existing.status}' status.`,
      409,
      'INVALID_STATUS_TRANSITION'
    );
  }

  const updated = await SparePartRequest.findByIdAndUpdate(
    existing._id,
    {
      $set: { status: REQUEST_STATUSES.CANCELLED },
      $push: {
        statusHistory: {
          status: REQUEST_STATUSES.CANCELLED,
          changedBy: user._id,
          note: note || 'Request cancelled by factory',
          changedAt: new Date(),
        },
      },
    },
    { new: true }
  );

  const supplierProfile = await SupplierProfile.findById(updated.supplierId).select('userId').lean();
  if (supplierProfile?.userId) {
    await createNotification({
      userId: supplierProfile.userId,
      type: NOTIFICATION_TYPES.REQUEST_STATUS,
      title: 'Request Cancelled',
      message: `Factory cancelled request ${updated.requestId}.`,
      link: `/supplier/requests`,
    });
  }

  return updated;
}

module.exports = {
  createRequest,
  listRequests,
  getRequestById,
  acceptRequest,
  rejectRequest,
  updateRequestStatus,
  cancelRequest,
};
