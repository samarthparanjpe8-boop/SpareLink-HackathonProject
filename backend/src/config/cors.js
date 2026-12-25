const env = require('./env');
const AppError = require('../utils/AppError');

function getAllowedOrigins() {
  const configuredOrigins = env.CLIENT_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const origins = new Set(configuredOrigins);

  if (env.NODE_ENV !== 'production') {
    origins.add('http://localhost:3000');
    origins.add('http://127.0.0.1:3000');
    origins.add('http://localhost:5173');
    origins.add('http://127.0.0.1:5173');
  }

  return origins;
}

const corsOptions = {
  origin(origin, callback) {
    // Allow requests without an Origin header (curl, server-to-server, health probes)
    if (!origin) {
      return callback(null, true);
    }

    const allowedOrigins = getAllowedOrigins();
    if (allowedOrigins.has(origin)) {
      return callback(null, true);
    }

    return callback(new AppError(`Origin ${origin} is not allowed by CORS`, 403, 'CORS_FORBIDDEN'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'Idempotency-Key',
    'X-Webhook-Signature',
    'X-Razorpay-Signature',
    'X-Webhook-Timestamp',
  ],
};

module.exports = {
  corsOptions,
  getAllowedOrigins,
};
