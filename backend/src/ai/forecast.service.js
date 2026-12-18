const mongoose = require('mongoose');
const AIForecast = require('../models/AIForecast');
const Transaction = require('../models/Transaction');
const { FORECAST_CONFIDENCE, ACTIVE_TRANSACTION_STATUSES } = require('../constants/statuses');
const { getPartTransactionSeries, computeStats } = require('./transaction-analysis.service');

const MIN_TRANSACTIONS_FOR_FORECAST = 3;
const MODEL_VERSION = 'wma-ses-v1';

/**
 * Weighted Moving Average giving linearly higher weight to recent orders.
 */
function weightedMovingAverage(values) {
  if (!values.length) return 0;
  let weightSum = 0;
  let weightedTotal = 0;
  for (let i = 0; i < values.length; i += 1) {
    const w = i + 1;
    weightedTotal += values[i] * w;
    weightSum += w;
  }
  return weightedTotal / weightSum;
}

/**
 * Simple Exponential Smoothing (alpha = 0.4).
 */
function simpleExponentialSmoothing(values, alpha = 0.4) {
  if (!values.length) return 0;
  let level = values[0];
  for (let i = 1; i < values.length; i += 1) {
    level = alpha * values[i] + (1 - alpha) * level;
  }
  return level;
}

function classifyConfidence({ transactionCount, qtyCv, intervalCv }) {
  if (transactionCount < MIN_TRANSACTIONS_FOR_FORECAST) {
    return FORECAST_CONFIDENCE.INSUFFICIENT_DATA;
  }
  const combinedCv = Math.max(qtyCv || 0, intervalCv || 0);
  if (transactionCount >= 5 && combinedCv <= 0.25) {
    return FORECAST_CONFIDENCE.HIGH;
  }
  if (combinedCv <= 0.55) {
    return FORECAST_CONFIDENCE.MEDIUM;
  }
  return FORECAST_CONFIDENCE.LOW;
}

/**
 * Generates deterministic forecasts for an organisation (factory or supplier)
 * from confirmed historical transactions and persists snapshots in AIForecast.
 */
async function generateForecastsForOrganisation({
  organisationId,
  organisationType,
  industryId,
  horizonDays = 30,
  persist = true,
}) {
  const seriesList = await getPartTransactionSeries({
    organisationId,
    organisationType,
    industryId,
  });

  if (seriesList.length === 0) {
    return {
      modelVersion: MODEL_VERSION,
      minimumTransactionsRequired: MIN_TRANSACTIONS_FOR_FORECAST,
      hasSufficientData: false,
      insufficientDataReason:
        'No confirmed transactions found yet. At least 3 confirmed transactions per spare part are required to generate demand predictions.',
      forecasts: [],
      insufficientParts: [],
    };
  }

  const forecasts = [];
  const insufficientParts = [];

  for (const series of seriesList) {
    if (series.transactionCount < MIN_TRANSACTIONS_FOR_FORECAST) {
      insufficientParts.push({
        sparePartId: series.sparePartId,
        partName: series.part?.name || 'Unknown Part',
        partNumber: series.part?.partNumber || null,
        componentCategory: series.componentCategory,
        confirmedTransactions: series.transactionCount,
        requiredTransactions: MIN_TRANSACTIONS_FOR_FORECAST,
        confidence: FORECAST_CONFIDENCE.INSUFFICIENT_DATA,
        note: `Need ${MIN_TRANSACTIONS_FOR_FORECAST - series.transactionCount} more confirmed transaction(s) to compute a reliable reorder estimate.`,
      });
      continue;
    }

    const recentQuantities = series.cleanedQuantities.slice(-6);
    const wmaQty = weightedMovingAverage(recentQuantities);
    const sesQty = simpleExponentialSmoothing(recentQuantities, 0.4);
    const expectedOrderQty = Math.max(1, Math.round((wmaQty + sesQty) / 2));
    const margin = Math.max(1, Math.round(series.qtyStdDev || expectedOrderQty * 0.2));
    const minQty = Math.max(1, expectedOrderQty - margin);
    const maxQty = expectedOrderQty + margin;

    const intervalStats = computeStats(series.intervalsDays);
    const weightedInterval = Math.max(
      1,
      Math.round(weightedMovingAverage(series.intervalsDays.slice(-5)))
    );

    const lastDate = new Date(series.lastDate);
    const predictedReorderDate = new Date(lastDate.getTime() + weightedInterval * 24 * 60 * 60 * 1000);
    const daysUntilReorder = Math.round(
      (predictedReorderDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );

    // Horizon demand scaled proportionally to cycle rate
    const cyclesInHorizon = Math.max(0.5, horizonDays / weightedInterval);
    const predictedDemand = Math.max(1, Math.round(expectedOrderQty * cyclesInHorizon));

    const spanDays = Math.round(
      (lastDate.getTime() - new Date(series.firstDate).getTime()) / (1000 * 60 * 60 * 24)
    );
    const seasonalityEvaluated = spanDays >= 365 && series.transactionCount >= 8;

    const confidenceLevel = classifyConfidence({
      transactionCount: series.transactionCount,
      qtyCv: series.qtyCv,
      intervalCv: intervalStats.cv,
    });

    const confidenceNote =
      confidenceLevel === FORECAST_CONFIDENCE.LOW
        ? 'High variance in historical order quantities or intervals; treat as a rough directional estimate.'
        : series.outlierAdjusted
          ? 'Historical spike adjusted via IQR bounds for stability.'
          : 'Based on recurring confirmed transaction cycles.';

    if (persist && series.industryId) {
      await AIForecast.create({
        organisationId,
        organisationType,
        industryId: series.industryId,
        sparePartId: series.sparePartId,
        historicalDataWindow: {
          startDate: series.firstDate,
          endDate: series.lastDate,
          transactionCount: series.transactionCount,
        },
        predictionHorizonDays: horizonDays,
        predictedQuantity: {
          expected: expectedOrderQty,
          min: minQty,
          max: maxQty,
        },
        predictedReorderDate,
        predictedDemand,
        confidenceOrUncertainty: {
          level: confidenceLevel,
          coefficientOfVariation: Number(Math.max(series.qtyCv, intervalStats.cv).toFixed(3)),
          note: confidenceNote,
        },
        modelVersion: MODEL_VERSION,
        generatedAt: new Date(),
      });
    }

    forecasts.push({
      dataType: 'ai_model_estimate',
      sparePartId: series.sparePartId,
      part: series.part
        ? {
            _id: series.part._id,
            name: series.part.name,
            partNumber: series.part.partNumber,
            componentCategory: series.part.componentCategory,
            price: series.part.price,
            availableQuantity: series.part.availableQuantity,
          }
        : null,
      industryId: series.industryId,
      componentCategory: series.componentCategory,
      history: {
        confirmedTransactions: series.transactionCount,
        firstPurchaseDate: series.firstDate,
        lastPurchaseDate: series.lastDate,
        averageIntervalDays: weightedInterval,
        averageUnitPrice: series.avgUnitPrice,
      },
      prediction: {
        horizonDays,
        predictedReorderDate,
        daysUntilReorder,
        predictedQuantityRange: {
          expected: expectedOrderQty,
          min: minQty,
          max: maxQty,
        },
        predictedDemandForHorizon: predictedDemand,
        estimatedExpenditure: Number((expectedOrderQty * series.avgUnitPrice).toFixed(2)),
        confidence: confidenceLevel,
        uncertaintyNote: confidenceNote,
        seasonalityEvaluated,
        disclaimer:
          'Statistical estimate based on confirmed historical transactions; not a guaranteed order.',
      },
    });
  }

  forecasts.sort(
    (a, b) => new Date(a.prediction.predictedReorderDate) - new Date(b.prediction.predictedReorderDate)
  );

  return {
    modelVersion: MODEL_VERSION,
    minimumTransactionsRequired: MIN_TRANSACTIONS_FOR_FORECAST,
    hasSufficientData: forecasts.length > 0,
    insufficientDataReason:
      forecasts.length === 0
        ? `Insufficient transaction history. Found ${insufficientParts.length} part(s) with fewer than ${MIN_TRANSACTIONS_FOR_FORECAST} confirmed transactions.`
        : null,
    forecasts,
    insufficientParts,
  };
}

/**
 * Supplier-specific demand & inventory risk intelligence.
 */
async function getSupplierDemandInsights({ supplierId, horizonDays = 30 }) {
  const SparePart = mongoose.model('SparePart');
  const supplierObjId = new mongoose.Types.ObjectId(supplierId);

  const forecastResult = await generateForecastsForOrganisation({
    organisationId: supplierId,
    organisationType: 'supplier',
    horizonDays,
    persist: true,
  });

  const activeParts = await SparePart.find({ supplierId: supplierObjId, isActive: true })
    .select('name partNumber componentCategory availableQuantity lowStockThreshold price industryIds')
    .lean();

  const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  const recentPartIds = await Transaction.distinct('sparePartId', {
    supplierId: supplierObjId,
    transactionStatus: { $in: ACTIVE_TRANSACTION_STATUSES },
    transactionDate: { $gte: ninetyDaysAgo },
  });
  const recentSet = new Set(recentPartIds.map((id) => String(id)));

  const slowMovingParts = activeParts
    .filter((p) => !recentSet.has(String(p._id)))
    .map((p) => ({
      sparePartId: p._id,
      name: p.name,
      partNumber: p.partNumber,
      componentCategory: p.componentCategory,
      availableQuantity: p.availableQuantity,
      reason: 'Zero confirmed sales in the last 90 days.',
    }));

  const forecastMap = new Map(
    forecastResult.forecasts.map((f) => [String(f.sparePartId), f])
  );

  const stockoutRisks = activeParts
    .map((p) => {
      const f = forecastMap.get(String(p._id));
      const predictedNeed = f ? f.prediction.predictedDemandForHorizon : 0;
      const threshold = p.lowStockThreshold ?? 5;
      const isBelowThreshold = p.availableQuantity <= threshold;
      const isBelowForecast = f && p.availableQuantity < predictedNeed;

      if (!isBelowThreshold && !isBelowForecast) return null;

      return {
        sparePartId: p._id,
        name: p.name,
        partNumber: p.partNumber,
        availableQuantity: p.availableQuantity,
        lowStockThreshold: threshold,
        predictedDemandForHorizon: predictedNeed,
        confidence: f ? f.prediction.confidence : FORECAST_CONFIDENCE.INSUFFICIENT_DATA,
        riskLevel:
          p.availableQuantity === 0 || (f && p.availableQuantity < predictedNeed * 0.5)
            ? 'high'
            : 'medium',
        recommendedRestockQty: Math.max(
          threshold * 2 - p.availableQuantity,
          predictedNeed - p.availableQuantity,
          1
        ),
      };
    })
    .filter(Boolean);

  return {
    dataType: 'supplier_demand_intelligence',
    ...forecastResult,
    stockoutRisks,
    slowMovingParts,
  };
}

module.exports = {
  MIN_TRANSACTIONS_FOR_FORECAST,
  MODEL_VERSION,
  weightedMovingAverage,
  simpleExponentialSmoothing,
  generateForecastsForOrganisation,
  getSupplierDemandInsights,
};
