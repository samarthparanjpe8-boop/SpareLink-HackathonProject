const express = require('express');
const controller = require('./ai.controller');
const { protect, authorize } = require('../middlewares/part2AuthBridge');
const { validatePart2 } = require('../middlewares/part2Validate');
const { aiRateLimiter, chatRateLimiter } = require('../middlewares/aiRateLimit.middleware');
const {
  forecastQuerySchema,
  chatRequestSchema,
  chatHistoryParamSchema,
} = require('../validators/ai.validator');

const router = express.Router();

router.use(protect, aiRateLimiter);

router.get('/insights', authorize('factory', 'supplier'), validatePart2(forecastQuerySchema), controller.getInsights);
router.get('/transaction-analysis', authorize('factory', 'supplier'), validatePart2(forecastQuerySchema), controller.getTransactionAnalysis);
router.get('/demand-forecast', authorize('factory', 'supplier'), validatePart2(forecastQuerySchema), controller.getDemandForecast);
router.get('/reorder-recommendations', authorize('factory'), validatePart2(forecastQuerySchema), controller.getReorderRecommendations);
router.get('/industry-demand', authorize('factory', 'supplier'), validatePart2(forecastQuerySchema), controller.getIndustryDemand);
router.get('/supplier-insights', authorize('supplier'), validatePart2(forecastQuerySchema), controller.getSupplierInsights);

router.post('/chat', authorize('factory', 'supplier'), chatRateLimiter, validatePart2(chatRequestSchema), controller.postChat);
router.get('/chat/history', authorize('factory', 'supplier'), controller.getChatHistory);
router.delete('/chat/history/:id', authorize('factory', 'supplier'), validatePart2(chatHistoryParamSchema), controller.deleteChatHistory);

module.exports = router;
