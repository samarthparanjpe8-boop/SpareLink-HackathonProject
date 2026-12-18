const { getGeminiModel, generateTextWithTimeout } = require('../config/gemini');
const { buildForecastExplanationPrompt } = require('./prompt.service');
const { generateForecastsForOrganisation } = require('./forecast.service');

function buildDeterministicExplanation(forecast) {
  const partName = forecast.part?.name || 'this spare part';
  const count = forecast.history.confirmedTransactions;
  const interval = forecast.history.averageIntervalDays;
  const range = forecast.prediction.predictedQuantityRange;
  const days = forecast.prediction.daysUntilReorder;

  const timingText =
    days <= 0
      ? 'is due now or overdue based on your past cycle'
      : `may be needed within approximately ${days} day(s)`;

  return `Based on ${count} confirmed transaction(s) for ${partName} averaging every ${interval} day(s), your next requirement ${timingText} for an estimated ${range.min}–${range.max} units (estimate only, not a guaranteed order).`;
}

async function generateExplanation(forecast) {
  const fallback = buildDeterministicExplanation(forecast);
  const model = getGeminiModel({
    systemInstruction: buildForecastExplanationPrompt(),
    temperature: 0.2,
    maxOutputTokens: 160,
  });

  if (!model) return fallback;

  try {
    const payload = {
      partName: forecast.part?.name,
      confirmedTransactions: forecast.history.confirmedTransactions,
      averageIntervalDays: forecast.history.averageIntervalDays,
      daysUntilReorder: forecast.prediction.daysUntilReorder,
      predictedQuantityRange: forecast.prediction.predictedQuantityRange,
      confidence: forecast.prediction.confidence,
    };
    const text = await generateTextWithTimeout(model, JSON.stringify(payload), 3500);
    return text || fallback;
  } catch {
    return fallback;
  }
}

async function getReorderRecommendations({ factoryId, industryId, horizonDays = 30 }) {
  const result = await generateForecastsForOrganisation({
    organisationId: factoryId,
    organisationType: 'factory',
    industryId,
    horizonDays,
    persist: true,
  });

  const recommendations = await Promise.all(
    result.forecasts.map(async (f) => ({
      sparePart: f.part || { _id: f.sparePartId, componentCategory: f.componentCategory },
      history: f.history,
      prediction: f.prediction,
      explanation: await generateExplanation(f),
      recommendedAction: {
        label: 'Find Matching Suppliers & Parts',
        route: `/factory/parts?q=${encodeURIComponent(f.part?.partNumber || f.part?.name || '')}`,
      },
    }))
  );

  return {
    hasSufficientData: result.hasSufficientData,
    minimumTransactionsRequired: result.minimumTransactionsRequired,
    insufficientDataReason: result.insufficientDataReason,
    recommendations,
    insufficientParts: result.insufficientParts,
  };
}

module.exports = {
  buildDeterministicExplanation,
  getReorderRecommendations,
};
