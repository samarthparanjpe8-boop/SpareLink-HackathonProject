const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const { ACTIVE_TRANSACTION_STATUSES } = require('../constants/statuses');

const MIN_FACTORIES_FOR_INDUSTRY_DEMAND = 3;

/**
 * Winsorizes quantity outliers using IQR bounds when >= 4 data points exist
 * so a one-off emergency bulk purchase does not skew baseline demand velocity.
 */
function winsorizeQuantities(quantities) {
  if (!Array.isArray(quantities) || quantities.length < 4) {
    return { values: quantities, outlierAdjusted: false };
  }

  const sorted = [...quantities].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  const iqr = q3 - q1;
  const lower = Math.max(1, q1 - 1.5 * iqr);
  const upper = q3 + 1.5 * iqr;

  let outlierAdjusted = false;
  const values = quantities.map((q) => {
    if (q < lower) {
      outlierAdjusted = true;
      return lower;
    }
    if (q > upper) {
      outlierAdjusted = true;
      return upper;
    }
    return q;
  });

  return { values, outlierAdjusted };
}

function computeStats(numbers) {
  if (!numbers.length) return { mean: 0, stdDev: 0, cv: 0 };
  const mean = numbers.reduce((s, n) => s + n, 0) / numbers.length;
  if (numbers.length < 2) return { mean, stdDev: 0, cv: 0 };
  const variance =
    numbers.reduce((s, n) => s + (n - mean) ** 2, 0) / (numbers.length - 1);
  const stdDev = Math.sqrt(variance);
  const cv = mean > 0 ? stdDev / mean : 0;
  return { mean, stdDev, cv };
}

/**
 * Groups confirmed transactions by sparePartId for a given factory or supplier
 * and computes factual intervals, quantities, and spend/revenue trends.
 */
async function getPartTransactionSeries({ organisationId, organisationType, industryId }) {
  const orgObjId = new mongoose.Types.ObjectId(organisationId);
  const match = {
    [organisationType === 'factory' ? 'factoryId' : 'supplierId']: orgObjId,
    transactionStatus: { $in: ACTIVE_TRANSACTION_STATUSES },
  };
  if (industryId) {
    match.industryId = new mongoose.Types.ObjectId(industryId);
  }

  const grouped = await Transaction.aggregate([
    { $match: match },
    { $sort: { transactionDate: 1 } },
    {
      $group: {
        _id: '$sparePartId',
        industryId: { $first: '$industryId' },
        componentCategory: { $first: '$componentCategory' },
        transactions: {
          $push: {
            quantity: '$quantity',
            unitPrice: '$unitPrice',
            totalAmount: '$totalAmount',
            transactionDate: '$transactionDate',
          },
        },
        totalQuantity: { $sum: '$quantity' },
        totalAmount: { $sum: '$totalAmount' },
        count: { $sum: 1 },
        firstDate: { $min: '$transactionDate' },
        lastDate: { $max: '$transactionDate' },
      },
    },
    {
      $lookup: {
        from: 'spareparts',
        localField: '_id',
        foreignField: '_id',
        as: 'part',
      },
    },
    { $unwind: { path: '$part', preserveNullAndEmptyArrays: true } },
    { $sort: { count: -1, lastDate: -1 } },
  ]);

  return grouped.map((item) => {
    const txns = item.transactions || [];
    const intervalsDays = [];
    for (let i = 1; i < txns.length; i += 1) {
      const diffMs = new Date(txns[i].transactionDate) - new Date(txns[i - 1].transactionDate);
      const diffDays = Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)));
      intervalsDays.push(diffDays);
    }

    const rawQuantities = txns.map((t) => t.quantity);
    const { values: cleanedQuantities, outlierAdjusted } = winsorizeQuantities(rawQuantities);
    const qtyStats = computeStats(cleanedQuantities);
    const intervalStats = computeStats(intervalsDays);
    const avgUnitPrice =
      txns.reduce((s, t) => s + t.unitPrice, 0) / (txns.length || 1);

    return {
      sparePartId: item._id,
      part: item.part || null,
      industryId: item.industryId,
      componentCategory: item.componentCategory,
      transactionCount: item.count,
      totalQuantity: item.totalQuantity,
      totalAmount: Number(item.totalAmount.toFixed(2)),
      avgUnitPrice: Number(avgUnitPrice.toFixed(2)),
      firstDate: item.firstDate,
      lastDate: item.lastDate,
      intervalsDays,
      avgIntervalDays: intervalStats.mean ? Math.round(intervalStats.mean) : null,
      intervalStdDev: Number(intervalStats.stdDev.toFixed(2)),
      cleanedQuantities,
      outlierAdjusted,
      qtyMean: Number(qtyStats.mean.toFixed(2)),
      qtyStdDev: Number(qtyStats.stdDev.toFixed(2)),
      qtyCv: Number(qtyStats.cv.toFixed(3)),
      transactions: txns,
    };
  });
}

async function analyseOrganisationTransactions({ organisationId, organisationType, industryId }) {
  const orgObjId = new mongoose.Types.ObjectId(organisationId);
  const orgField = organisationType === 'factory' ? 'factoryId' : 'supplierId';
  const match = {
    [orgField]: orgObjId,
    transactionStatus: { $in: ACTIVE_TRANSACTION_STATUSES },
  };
  if (industryId) {
    match.industryId = new mongoose.Types.ObjectId(industryId);
  }

  const [partSeries, monthlyTrends, categoryBreakdown, industryBreakdown] = await Promise.all([
    getPartTransactionSeries({ organisationId, organisationType, industryId }),
    Transaction.aggregate([
      { $match: match },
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
      { $match: match },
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
      { $match: match },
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
  ]);

  const totalTransactions = partSeries.reduce((s, p) => s + p.transactionCount, 0);
  const totalAmount = Number(partSeries.reduce((s, p) => s + p.totalAmount, 0).toFixed(2));
  const intervals = partSeries.map((p) => p.avgIntervalDays).filter((v) => v !== null);
  const overallAvgIntervalDays = intervals.length
    ? Math.round(intervals.reduce((s, n) => s + n, 0) / intervals.length)
    : null;

  return {
    dataType: 'factual_historical',
    summary: {
      totalTransactions,
      totalAmount,
      distinctPartsCount: partSeries.length,
      overallAvgIntervalDays,
    },
    monthlyTrends,
    categoryBreakdown,
    industryBreakdown,
    frequentlyPurchasedParts: partSeries.slice(0, 10).map((p) => ({
      sparePartId: p.sparePartId,
      partName: p.part?.name || 'Unknown Part',
      partNumber: p.part?.partNumber || null,
      componentCategory: p.componentCategory,
      transactionCount: p.transactionCount,
      totalQuantity: p.totalQuantity,
      totalAmount: p.totalAmount,
      avgIntervalDays: p.avgIntervalDays,
      lastDate: p.lastDate,
    })),
  };
}

/**
 * Privacy-gated industry-level demand intelligence.
 * Never exposes individual company records and suppresses any industry/category
 * slice with fewer than MIN_FACTORIES_FOR_INDUSTRY_DEMAND distinct factories.
 */
async function getIndustryDemandAggregates({ industryId } = {}) {
  const match = {
    transactionStatus: { $in: ACTIVE_TRANSACTION_STATUSES },
  };
  if (industryId) {
    match.industryId = new mongoose.Types.ObjectId(industryId);
  }

  const rows = await Transaction.aggregate([
    { $match: match },
    {
      $group: {
        _id: {
          industryId: '$industryId',
          componentCategory: '$componentCategory',
        },
        distinctFactories: { $addToSet: '$factoryId' },
        transactionCount: { $sum: 1 },
        totalQuantity: { $sum: '$quantity' },
      },
    },
    {
      $project: {
        _id: 0,
        industryId: '$_id.industryId',
        componentCategory: '$_id.componentCategory',
        distinctFactoryCount: { $size: '$distinctFactories' },
        transactionCount: 1,
        totalQuantity: 1,
      },
    },
    {
      $match: {
        distinctFactoryCount: { $gte: MIN_FACTORIES_FOR_INDUSTRY_DEMAND },
      },
    },
    {
      $lookup: {
        from: 'industries',
        localField: 'industryId',
        foreignField: '_id',
        as: 'industry',
      },
    },
    { $unwind: { path: '$industry', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        industryId: 1,
        industryName: { $ifNull: ['$industry.name', 'Unknown Industry'] },
        componentCategory: 1,
        distinctFactoryCount: 1,
        transactionCount: 1,
        totalQuantity: 1,
      },
    },
    { $sort: { totalQuantity: -1 } },
  ]);

  return {
    privacyThresholdMinFactories: MIN_FACTORIES_FOR_INDUSTRY_DEMAND,
    hasSufficientAggregateData: rows.length > 0,
    message:
      rows.length > 0
        ? 'Anonymised aggregate demand across participating factories.'
        : `Insufficient cross-company data: at least ${MIN_FACTORIES_FOR_INDUSTRY_DEMAND} distinct factories must transact in an industry category before aggregate insights are displayed.`,
    data: rows,
  };
}

module.exports = {
  MIN_FACTORIES_FOR_INDUSTRY_DEMAND,
  winsorizeQuantities,
  computeStats,
  getPartTransactionSeries,
  analyseOrganisationTransactions,
  getIndustryDemandAggregates,
};
