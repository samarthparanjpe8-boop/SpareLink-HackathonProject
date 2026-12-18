const Transaction = require('../models/Transaction');
const { Part2Error, parsePagination } = require('../utils/part2Helpers');

async function listTransactions({ role, profileId, query }) {
  const { page, limit, skip } = parsePagination(query);

  const filter = {};
  if (role === 'factory') {
    filter.factoryId = profileId;
    if (query.counterpartyId) filter.supplierId = query.counterpartyId;
  } else if (role === 'supplier') {
    filter.supplierId = profileId;
    if (query.counterpartyId) filter.factoryId = query.counterpartyId;
  } else if (role !== 'admin') {
    throw new Part2Error('Unauthorised role for transaction history.', 403, 'FORBIDDEN');
  }

  if (query.industryId) filter.industryId = query.industryId;
  if (query.category) filter.componentCategory = query.category;
  if (query.status) filter.transactionStatus = query.status;

  if (query.fromDate || query.toDate) {
    filter.transactionDate = {};
    if (query.fromDate) filter.transactionDate.$gte = new Date(query.fromDate);
    if (query.toDate) filter.transactionDate.$lte = new Date(query.toDate);
  }

  const [items, total] = await Promise.all([
    Transaction.find(filter)
      .populate('factoryId', 'companyName city state')
      .populate('supplierId', 'businessName supplierType city state')
      .populate('sparePartId', 'name partNumber manufacturer componentCategory condition')
      .populate('industryId', 'name slug')
      .populate('requestId', 'requestId deliveryLocation requiredDeliveryDate')
      .sort({ transactionDate: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Transaction.countDocuments(filter),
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

async function getTransactionById({ transactionId, role, profileId }) {
  const txn = await Transaction.findById(transactionId)
    .populate('factoryId', 'companyName city state address')
    .populate('supplierId', 'businessName supplierType city state address')
    .populate('sparePartId', 'name partNumber manufacturer componentCategory specifications condition')
    .populate('industryId', 'name slug')
    .populate('requestId', 'requestId quantity targetPrice quotedPrice deliveryLocation statusHistory')
    .lean();

  if (!txn) {
    throw new Part2Error('Transaction not found.', 404, 'TRANSACTION_NOT_FOUND');
  }

  const isFactoryOwner = role === 'factory' && String(txn.factoryId?._id || txn.factoryId) === String(profileId);
  const isSupplierOwner = role === 'supplier' && String(txn.supplierId?._id || txn.supplierId) === String(profileId);

  if (!isFactoryOwner && !isSupplierOwner && role !== 'admin') {
    throw new Part2Error('You are not authorised to view this transaction.', 403, 'FORBIDDEN');
  }

  return txn;
}

module.exports = {
  listTransactions,
  getTransactionById,
};
