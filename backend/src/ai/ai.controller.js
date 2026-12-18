const aiService = require('./ai.service');
const chatbotService = require('./chatbot.service');
const { asyncHandler } = require('../utils/part2Helpers');

const getInsights = asyncHandler(async (req, res) => {
  const data = await aiService.getCombinedInsights({
    role: req.user.role,
    profileId: req.profile._id,
    industryId: req.query.industryId,
    horizonDays: req.query.horizonDays || 30,
  });
  res.json({ success: true, data });
});

const getTransactionAnalysis = asyncHandler(async (req, res) => {
  const data = await aiService.analyseOrganisationTransactions({
    organisationId: req.profile._id,
    organisationType: req.user.role,
    industryId: req.query.industryId,
  });
  res.json({ success: true, data });
});

const getDemandForecast = asyncHandler(async (req, res) => {
  const data = await aiService.generateForecastsForOrganisation({
    organisationId: req.profile._id,
    organisationType: req.user.role,
    industryId: req.query.industryId,
    horizonDays: req.query.horizonDays || 30,
    persist: true,
  });
  res.json({ success: true, data });
});

const getReorderRecommendations = asyncHandler(async (req, res) => {
  const data = await aiService.getReorderRecommendations({
    factoryId: req.profile._id,
    industryId: req.query.industryId,
    horizonDays: req.query.horizonDays || 30,
  });
  res.json({ success: true, data });
});

const getIndustryDemand = asyncHandler(async (req, res) => {
  const data = await aiService.getIndustryDemandAggregates({
    industryId: req.query.industryId,
  });
  res.json({ success: true, ...data });
});

const getSupplierInsights = asyncHandler(async (req, res) => {
  const data = await aiService.getSupplierDemandInsights({
    supplierId: req.profile._id,
    horizonDays: req.query.horizonDays || 30,
  });
  res.json({ success: true, data });
});

const postChat = asyncHandler(async (req, res) => {
  const data = await chatbotService.processChatMessage({
    user: req.user,
    profile: req.profile,
    message: req.body.message,
    conversationId: req.body.conversationId,
  });
  res.json({ success: true, data });
});

const getChatHistory = asyncHandler(async (req, res) => {
  const conversations = await chatbotService.getChatHistory(req.user._id);
  res.json({ success: true, data: conversations });
});

const deleteChatHistory = asyncHandler(async (req, res) => {
  await chatbotService.deleteChatConversation(req.user._id, req.params.id);
  res.json({ success: true, message: 'Conversation deleted.' });
});

module.exports = {
  getInsights,
  getTransactionAnalysis,
  getDemandForecast,
  getReorderRecommendations,
  getIndustryDemand,
  getSupplierInsights,
  postChat,
  getChatHistory,
  deleteChatHistory,
};
