const rateLimit = require('express-rate-limit');

const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 500 : 40,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (req.user?._id ? String(req.user._id) : req.ip),
  message: {
    success: false,
    code: 'AI_RATE_LIMIT',
    message: 'Too many AI requests. Please wait a few minutes and try again.',
  },
});

const chatRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 500 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (req.user?._id ? String(req.user._id) : req.ip),
  message: {
    success: false,
    code: 'CHAT_RATE_LIMIT',
    message: 'Chat rate limit reached (20 messages per 15 minutes). Please wait before sending more messages.',
  },
});

module.exports = {
  aiRateLimiter,
  chatRateLimiter,
};
