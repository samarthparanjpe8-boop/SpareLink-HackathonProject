const {
  analyseOrganisationTransactions,
  getIndustryDemandAggregates,
} = require('./transaction-analysis.service');
const {
  generateForecastsForOrganisation,
  getSupplierDemandInsights,
} = require('./forecast.service');
const { getReorderRecommendations } = require('./recommendation.service');

async function getCombinedInsights({ role, profileId, industryId, horizonDays = 30 }) {
  const [historicalAnalysis, forecastResult] = await Promise.all([
    analyseOrganisationTransactions({
      organisationId: profileId,
      organisationType: role,
      industryId,
    }),
    generateForecastsForOrganisation({
      organisationId: profileId,
      organisationType: role,
      industryId,
      horizonDays,
      persist: true,
    }),
  ]);

  return {
    historicalAnalysis,
    predictiveAnalysis: forecastResult,
  };
}

module.exports = {
  getCombinedInsights,
  analyseOrganisationTransactions,
  generateForecastsForOrganisation,
  getReorderRecommendations,
  getIndustryDemandAggregates,
  getSupplierDemandInsights,
};
