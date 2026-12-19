const mongoose = require('mongoose');
const SparePartRequest = require('../models/SparePartRequest');
const Transaction = require('../models/Transaction');
const { ACTIVE_TRANSACTION_STATUSES } = require('../constants/statuses');

/**
 * Computes 100% factual historical factory procurement analytics from confirmed
 * transactions and requests. Never mixes AI estimates into this payload.
 */
async function getFactoryAnalytics(factoryId) {
  const factoryObjId = new mongoose.Types.ObjectId(factoryId);

  const [
    requestStatusCounts,
    txnSummary,
    monthlySpend,
    spendByIndustry,
    spendByCategory,
    topPurchasedParts,
    supplierDistribution,
  ] = await Promise.all([
    SparePartRequest.aggregate([
      { $match: { factoryId: factoryObjId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Transaction.aggregate([
      {
        $match: {
          factoryId: factoryObjId,
          transactionStatus: { $in: ACTIVE_TRANSACTION_STATUSES },
        },
      },
      {
        $group: {
          _id: null,
          totalTransactions: { $sum: 1 },
          totalExpenditure: { $sum: '$totalAmount' },
          totalQuantity: { $sum: '$quantity' },
          avgOrderValue: { $avg: '$totalAmount' },
        },
      },
    ]),
    Transaction.aggregate([
      {
        $match: {
          factoryId: factoryObjId,
          transactionStatus: { $in: ACTIVE_TRANSACTION_STATUSES },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$transactionDate' },
            month: { $month: '$transactionDate' },
          },
          transactionCount: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
          totalQuantity: { $sum: '$quantity' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      {
        $project: {
          _id: 0,
          period: {
            $concat: [
              { $toString: '$_id.year' },
              '-',
              {
                $cond: [
                  { $lt: ['$_id.month', 10] },
                  { $concat: ['0', { $toString: '$_id.month' }] },
                  { $toString: '$_id.month' },
                ],
              },
            ],
          },
          transactionCount: 1,
          totalAmount: { $round: ['$totalAmount', 2] },
          totalQuantity: 1,
        },
      },
    ]),
    Transaction.aggregate([
      {
        $match: {
          factoryId: factoryObjId,
          transactionStatus: { $in: ACTIVE_TRANSACTION_STATUSES },
        },
      },
      {
        $group: {
          _id: '$industryId',
          transactionCount: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
        },
      },
      {
        $lookup: {
          from: 'industries',
          localField: '_id',
          foreignField: '_id',
          as: 'industry',
        },
      },
      { $unwind: { path: '$industry', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          industryId: '$_id',
          industryName: { $ifNull: ['$industry.name', 'Unknown Industry'] },
          transactionCount: 1,
          totalAmount: { $round: ['$totalAmount', 2] },
        },
      },
      { $sort: { totalAmount: -1 } },
    ]),
    Transaction.aggregate([
      {
        $match: {
          factoryId: factoryObjId,
          transactionStatus: { $in: ACTIVE_TRANSACTION_STATUSES },
        },
      },
      {
        $group: {
          _id: '$componentCategory',
          transactionCount: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
          totalQuantity: { $sum: '$quantity' },
        },
      },
      {
        $project: {
          _id: 0,
          category: '$_id',
          transactionCount: 1,
          totalAmount: { $round: ['$totalAmount', 2] },
          totalQuantity: 1,
        },
      },
      { $sort: { totalAmount: -1 } },
    ]),
    Transaction.aggregate([
      {
        $match: {
          factoryId: factoryObjId,
          transactionStatus: { $in: ACTIVE_TRANSACTION_STATUSES },
        },
      },
      {
        $group: {
          _id: '$sparePartId',
          purchaseCount: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' },
          totalSpend: { $sum: '$totalAmount' },
          lastPurchaseDate: { $max: '$transactionDate' },
        },
      },
      { $sort: { purchaseCount: -1, totalQuantity: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'spareparts',
          localField: '_id',
          foreignField: '_id',
          as: 'part',
        },
      },
      { $unwind: { path: '$part', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          sparePartId: '$_id',
          partName: { $ifNull: ['$part.name', 'Unknown Part'] },
          partNumber: '$part.partNumber',
          componentCategory: '$part.componentCategory',
          purchaseCount: 1,
          totalQuantity: 1,
          totalSpend: { $round: ['$totalSpend', 2] },
          lastPurchaseDate: 1,
        },
      },
    ]),
    Transaction.aggregate([
      {
        $match: {
          factoryId: factoryObjId,
          transactionStatus: { $in: ACTIVE_TRANSACTION_STATUSES },
        },
      },
      {
        $group: {
          _id: '$supplierId',
          transactionCount: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
        },
      },
      { $sort: { totalAmount: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'supplierprofiles',
          localField: '_id',
          foreignField: '_id',
          as: 'supplier',
        },
      },
      { $unwind: { path: '$supplier', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          supplierId: '$_id',
          businessName: { $ifNull: ['$supplier.businessName', 'Unknown Supplier'] },
          supplierType: '$supplier.supplierType',
          transactionCount: 1,
          totalAmount: { $round: ['$totalAmount', 2] },
        },
      },
    ]),
  ]);

  const statusMap = requestStatusCounts.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});
  const totalRequests = Object.values(statusMap).reduce((sum, n) => sum + n, 0);

  return {
    dataType: 'factual_historical',
    requests: {
      total: totalRequests,
      byStatus: statusMap,
    },
    summary: txnSummary[0] || {
      totalTransactions: 0,
      totalExpenditure: 0,
      totalQuantity: 0,
      avgOrderValue: 0,
    },
    monthlyTrends: monthlySpend,
    spendByIndustry,
    spendByCategory,
    topPurchasedParts,
    supplierDistribution,
  };
}

/**
 * Computes 100% factual historical supplier sales & inventory analytics.
 */
async function getSupplierAnalytics(supplierId) {
  const supplierObjId = new mongoose.Types.ObjectId(supplierId);
  const SparePart = mongoose.model('SparePart');

  const [
    totalListings,
    activeListings,
    lowStockListings,
    stockBuckets,
    requestStatusCounts,
    salesSummary,
    monthlySales,
    demandByIndustry,
    revenueByCategory,
    mostRequestedParts,
    customerTransactions,
    customerRequests,
  ] = await Promise.all([
    SparePart.countDocuments({ supplierId: supplierObjId }),
    SparePart.countDocuments({ supplierId: supplierObjId, isActive: true }),
    SparePart.countDocuments({
      supplierId: supplierObjId,
      isActive: true,
      $expr: { $lte: ['$availableQuantity', { $ifNull: ['$lowStockThreshold', 5] }] },
    }),
    SparePart.aggregate([
      { $match: { supplierId: supplierObjId, isActive: true } },
      {
        $group: {
          _id: '$availabilityStatus',
          count: { $sum: 1 },
          stockValue: { $sum: { $multiply: ['$price', '$availableQuantity'] } },
        },
      },
    ]),
    SparePartRequest.aggregate([
      { $match: { supplierId: supplierObjId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Transaction.aggregate([
      {
        $match: {
          supplierId: supplierObjId,
          transactionStatus: { $in: ACTIVE_TRANSACTION_STATUSES },
        },
      },
      {
        $group: {
          _id: null,
          totalTransactions: { $sum: 1 },
          totalRevenue: { $sum: '$totalAmount' },
          totalUnitsSold: { $sum: '$quantity' },
          uniqueFactories: { $addToSet: '$factoryId' },
        },
      },
      {
        $project: {
          _id: 0,
          totalTransactions: 1,
          totalRevenue: { $round: ['$totalRevenue', 2] },
          totalUnitsSold: 1,
          uniqueCustomers: { $size: '$uniqueFactories' },
        },
      },
    ]),
    Transaction.aggregate([
      {
        $match: {
          supplierId: supplierObjId,
          transactionStatus: { $in: ACTIVE_TRANSACTION_STATUSES },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$transactionDate' },
            month: { $month: '$transactionDate' },
          },
          transactionCount: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
          unitsSold: { $sum: '$quantity' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      {
        $project: {
          _id: 0,
          period: {
            $concat: [
              { $toString: '$_id.year' },
              '-',
              {
                $cond: [
                  { $lt: ['$_id.month', 10] },
                  { $concat: ['0', { $toString: '$_id.month' }] },
                  { $toString: '$_id.month' },
                ],
              },
            ],
          },
          transactionCount: 1,
          revenue: { $round: ['$revenue', 2] },
          unitsSold: 1,
        },
      },
    ]),
    Transaction.aggregate([
      {
        $match: {
          supplierId: supplierObjId,
          transactionStatus: { $in: ACTIVE_TRANSACTION_STATUSES },
        },
      },
      {
        $group: {
          _id: '$industryId',
          transactionCount: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
          unitsSold: { $sum: '$quantity' },
        },
      },
      {
        $lookup: {
          from: 'industries',
          localField: '_id',
          foreignField: '_id',
          as: 'industry',
        },
      },
      { $unwind: { path: '$industry', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          industryId: '$_id',
          industryName: { $ifNull: ['$industry.name', 'Unknown Industry'] },
          transactionCount: 1,
          revenue: { $round: ['$revenue', 2] },
          unitsSold: 1,
        },
      },
      { $sort: { revenue: -1 } },
    ]),
    Transaction.aggregate([
      {
        $match: {
          supplierId: supplierObjId,
          transactionStatus: { $in: ACTIVE_TRANSACTION_STATUSES },
        },
      },
      {
        $group: {
          _id: '$componentCategory',
          transactionCount: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
          unitsSold: { $sum: '$quantity' },
        },
      },
      {
        $project: {
          _id: 0,
          category: { $ifNull: ['$_id', 'Uncategorised'] },
          label: { $ifNull: ['$_id', 'Uncategorised'] },
          value: { $round: ['$revenue', 2] },
          transactionCount: 1,
          unitsSold: 1,
        },
      },
      { $sort: { value: -1 } },
    ]),
    SparePartRequest.aggregate([
      { $match: { supplierId: supplierObjId } },
      {
        $group: {
          _id: '$sparePartId',
          requestCount: { $sum: 1 },
          totalRequestedQuantity: { $sum: '$quantity' },
        },
      },
      { $sort: { requestCount: -1, totalRequestedQuantity: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'spareparts',
          localField: '_id',
          foreignField: '_id',
          as: 'part',
        },
      },
      { $unwind: { path: '$part', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          sparePartId: '$_id',
          partName: { $ifNull: ['$part.name', 'Unknown Part'] },
          partNumber: '$part.partNumber',
          componentCategory: '$part.componentCategory',
          availableQuantity: '$part.availableQuantity',
          requestCount: 1,
          totalRequestedQuantity: 1,
        },
      },
    ]),
    Transaction.aggregate([
      {
        $match: {
          supplierId: supplierObjId,
          transactionStatus: { $in: ACTIVE_TRANSACTION_STATUSES },
        },
      },
      {
        $group: {
          _id: '$factoryId',
          confirmedTransactions: { $sum: 1 },
          totalRevenue: { $sum: '$totalAmount' },
          lastOrderDate: { $max: '$transactionDate' },
        },
      },
      {
        $lookup: {
          from: 'factoryprofiles',
          localField: '_id',
          foreignField: '_id',
          as: 'factory',
        },
      },
      { $unwind: { path: '$factory', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'industries',
          localField: 'factory.industries',
          foreignField: '_id',
          as: 'industryDocs',
        },
      },
      {
        $project: {
          _id: 0,
          factoryId: '$_id',
          companyName: { $ifNull: ['$factory.companyName', 'Unknown Factory'] },
          city: { $ifNull: ['$factory.city', ''] },
          industries: {
            $map: { input: '$industryDocs', as: 'ind', in: '$$ind.name' },
          },
          confirmedTransactions: 1,
          totalRevenue: { $round: ['$totalRevenue', 2] },
          lastOrderDate: 1,
        },
      },
      { $sort: { totalRevenue: -1 } },
      { $limit: 50 },
    ]),
    SparePartRequest.aggregate([
      { $match: { supplierId: supplierObjId } },
      {
        $group: {
          _id: '$factoryId',
          requestCount: { $sum: 1 },
        },
      },
    ]),
  ]);

  const statusMap = requestStatusCounts.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});

  const stockMovementSummary = {
    inStock: 0,
    lowStock: 0,
    outOfStock: 0,
    madeToOrder: 0,
    stockValue: 0,
  };
  for (const bucket of stockBuckets) {
    stockMovementSummary.stockValue += bucket.stockValue || 0;
    if (bucket._id === 'in_stock') stockMovementSummary.inStock += bucket.count;
    else if (bucket._id === 'low_stock') stockMovementSummary.lowStock += bucket.count;
    else if (bucket._id === 'out_of_stock') stockMovementSummary.outOfStock += bucket.count;
    else if (bucket._id === 'made_to_order') stockMovementSummary.madeToOrder += bucket.count;
  }
  stockMovementSummary.stockValue = Math.round(stockMovementSummary.stockValue * 100) / 100;

  const requestCountByFactory = new Map(
    customerRequests.map((r) => [String(r._id), r.requestCount])
  );
  const customerMap = new Map();
  for (const c of customerTransactions) {
    const key = String(c.factoryId);
    customerMap.set(key, {
      ...c,
      requestCount: requestCountByFactory.get(key) || c.confirmedTransactions,
    });
  }

  // Include factories that submitted requests even before a confirmed transaction
  const requestOnlyFactoryIds = customerRequests
    .map((r) => r._id)
    .filter((id) => id && !customerMap.has(String(id)));
  if (requestOnlyFactoryIds.length > 0) {
    const FactoryProfile = mongoose.model('FactoryProfile');
    const requestFactories = await FactoryProfile.find({ _id: { $in: requestOnlyFactoryIds } })
      .populate('industries', 'name')
      .select('companyName city industries')
      .lean();
    for (const f of requestFactories) {
      const key = String(f._id);
      customerMap.set(key, {
        factoryId: f._id,
        companyName: f.companyName || 'Unknown Factory',
        city: f.city || '',
        industries: (f.industries || []).map((ind) => ind.name).filter(Boolean),
        requestCount: requestCountByFactory.get(key) || 0,
        confirmedTransactions: 0,
        totalRevenue: 0,
        lastOrderDate: undefined,
      });
    }
  }

  const customers = Array.from(customerMap.values()).sort(
    (a, b) => b.totalRevenue - a.totalRevenue || b.requestCount - a.requestCount
  );

  return {
    dataType: 'factual_historical',
    inventory: {
      totalListings,
      activeListings,
      lowStockListings,
    },
    requests: {
      total: Object.values(statusMap).reduce((sum, n) => sum + n, 0),
      byStatus: statusMap,
    },
    summary: salesSummary[0] || {
      totalTransactions: 0,
      totalRevenue: 0,
      totalUnitsSold: 0,
      uniqueCustomers: 0,
    },
    monthlyTrends: monthlySales,
    demandByIndustry,
    revenueByCategory,
    mostRequestedParts,
    stockMovementSummary,
    customers,
  };
}

module.exports = {
  getFactoryAnalytics,
  getSupplierAnalytics,
};
