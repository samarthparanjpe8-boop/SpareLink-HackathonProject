const env = require('../config/env');
const AppError = require('../utils/AppError');

function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, 'NOT_FOUND'));
}

function mapMongooseError(err) {
  if (err.name === 'CastError') {
    return new AppError(`Invalid ${err.path}: ${err.value}`, 400, 'INVALID_ID');
  }

  if (err.name === 'ValidationError') {
    const fieldErrors = {};
    for (const [key, detail] of Object.entries(err.errors || {})) {
      fieldErrors[key] = detail.message;
    }
    return new AppError('Database validation failed', 400, 'VALIDATION_ERROR', fieldErrors);
  }

  if (err.code === 11000) {
    const duplicateFields = Object.keys(err.keyPattern || err.keyValue || {});
    const fieldLabel = duplicateFields.length > 0 ? duplicateFields.join(', ') : 'field';
    return new AppError(
      `Duplicate value for ${fieldLabel}`,
      409,
      'DUPLICATE_KEY',
      duplicateFields.reduce((acc, field) => {
        acc[field] = `${field} already exists`;
        return acc;
      }, {})
    );
  }

  if (err.name === 'MulterError') {
    return new AppError(`File upload error: ${err.message}`, 400, 'UPLOAD_ERROR');
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return new AppError('Invalid or expired authentication token', 401, 'UNAUTHORIZED');
  }

  return err;
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  const normalized = err instanceof AppError ? err : mapMongooseError(err);

  const statusCode = normalized.statusCode || 500;
  const message =
    normalized.isOperational || env.NODE_ENV !== 'production'
      ? normalized.message
      : 'Internal server error';
  const code = normalized.code || (statusCode >= 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST');

  if (statusCode >= 500 && env.NODE_ENV !== 'test') {
    console.error('[Error]', {
      code,
      message: err.message,
      stack: env.NODE_ENV === 'development' ? err.stack : undefined,
    });
  }

  const payload = {
    success: false,
    message,
    code,
  };

  if (normalized.fieldErrors) {
    payload.fieldErrors = normalized.fieldErrors;
  }

  if (env.NODE_ENV === 'development' && statusCode >= 500) {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
