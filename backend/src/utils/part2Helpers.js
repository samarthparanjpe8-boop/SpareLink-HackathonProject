const crypto = require('crypto');

/**
 * Lightweight error class compatible with both Part 1's global errorHandler
 * and Part 2's standalone test error handler.
 */
class Part2Error extends Error {
  constructor(message, statusCode = 500, code = 'PART2_ERROR', details = undefined) {
    super(message);
    this.name = 'Part2Error';
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;
    this.code = code;
    if (details !== undefined) {
      this.details = details;
      this.fieldErrors = details;
    }
    Error.captureStackTrace(this, this.constructor);
  }
}

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

function parsePagination(query = {}, defaults = { page: 1, limit: 20, maxLimit: 100 }) {
  const page = Math.max(1, parseInt(query.page, 10) || defaults.page);
  const rawLimit = parseInt(query.limit, 10) || defaults.limit;
  const limit = Math.min(defaults.maxLimit, Math.max(1, rawLimit));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

function generateReferenceCode(prefix) {
  const year = new Date().getUTCFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${year}-${suffix}`;
}

module.exports = {
  Part2Error,
  asyncHandler,
  parsePagination,
  generateReferenceCode,
};
