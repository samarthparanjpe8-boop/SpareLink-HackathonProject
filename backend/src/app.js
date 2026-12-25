const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const pino = require('pino');

const env = require('./config/env');
const { corsOptions } = require('./config/cors');
const { UPLOADS_ROOT } = require('./middlewares/upload.middleware');
const { apiLimiter } = require('./middlewares/rateLimit.middleware');
const { notFoundHandler, errorHandler } = require('./middlewares/error.middleware');
const v1Routes = require('./routes');
const sparebucksRoutes = require('./sparebucks/sparebucks.routes');

const app = express();

if (env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(cors(corsOptions));

if (env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else if (env.NODE_ENV === 'production') {
  const logger = pino({
    level: 'info',
    redact: ['req.headers.authorization', 'req.body.password'],
  });
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      logger.info({
        method: req.method,
        url: req.originalUrl,
        statusCode: res.statusCode,
        durationMs: Date.now() - start,
      });
    });
    next();
  });
}

app.use(
  express.json({
    limit: '2mb',
    verify: (req, _res, buf) => {
      if (req.originalUrl && req.originalUrl.startsWith('/api/payments/webhook')) {
        req.rawBody = Buffer.from(buf);
      }
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

app.use('/uploads', express.static(UPLOADS_ROOT));
app.use('/api/v1', apiLimiter, v1Routes);
app.use('/api', sparebucksRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
