const AppError = require('../utils/AppError');
const { PAISE_PER_SPAREBUCK } = require('./constants');

const MAX_SAFE_SB = Math.floor(Number.MAX_SAFE_INTEGER / PAISE_PER_SPAREBUCK);

function assertNonNegativeIntegerPaise(value, fieldName = 'amountInPaise') {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new AppError(
      `${fieldName} must be a non-negative safe integer in paise`,
      400,
      'INVALID_AMOUNT'
    );
  }
  return value;
}

function assertPositiveIntegerPaise(value, fieldName = 'amountInPaise') {
  assertNonNegativeIntegerPaise(value, fieldName);
  if (value <= 0) {
    throw new AppError(`${fieldName} must be greater than 0 paise`, 400, 'INVALID_AMOUNT');
  }
  return value;
}

function assertWholeRupeePaise(value, fieldName = 'amountInPaise') {
  assertPositiveIntegerPaise(value, fieldName);
  if (value % PAISE_PER_SPAREBUCK !== 0) {
    throw new AppError(
      `${fieldName} must be a whole-rupee multiple of 100 paise (1 SpareBuck = 100 paise)`,
      400,
      'WHOLE_RUPEE_REQUIRED'
    );
  }
  return value;
}

function assertPositiveIntegerSpareBucks(value, fieldName = 'spareBucks') {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0) {
    throw new AppError(
      `${fieldName} must be a positive whole integer`,
      400,
      'INVALID_SPAREBUCKS'
    );
  }
  if (value > MAX_SAFE_SB) {
    throw new AppError(`${fieldName} exceeds safe integer range`, 400, 'AMOUNT_OVERFLOW');
  }
  return value;
}

function assertNonNegativeIntegerSpareBucks(value, fieldName = 'spareBucks') {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new AppError(
      `${fieldName} must be a non-negative whole integer`,
      400,
      'INVALID_SPAREBUCKS'
    );
  }
  if (value > MAX_SAFE_SB) {
    throw new AppError(`${fieldName} exceeds safe integer range`, 400, 'AMOUNT_OVERFLOW');
  }
  return value;
}

function spareBucksToPaise(spareBucks) {
  assertNonNegativeIntegerSpareBucks(spareBucks, 'spareBucks');
  return spareBucks * PAISE_PER_SPAREBUCK;
}

function paiseToSpareBucksExact(paise) {
  assertNonNegativeIntegerPaise(paise, 'amountInPaise');
  if (paise % PAISE_PER_SPAREBUCK !== 0) {
    throw new AppError(
      'Cannot convert fractional paise exactly to whole SpareBucks',
      400,
      'WHOLE_RUPEE_REQUIRED'
    );
  }
  return paise / PAISE_PER_SPAREBUCK;
}

function paiseToSpareBucksFloor(paise) {
  assertNonNegativeIntegerPaise(paise, 'amountInPaise');
  return (paise - (paise % PAISE_PER_SPAREBUCK)) / PAISE_PER_SPAREBUCK;
}

/**
 * Safely converts an INR rupee value (e.g. legacy SparePart.price: 2200 or 199.5 or "19.99")
 * into exact integer paise using decimal string manipulation — zero floating-point multiplication.
 */
function parseInrPriceToPaise(price) {
  if (price === null || price === undefined) {
    throw new AppError('Price is missing', 400, 'INVALID_PRICE');
  }

  const raw = String(price).trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) {
    throw new AppError(
      `Price "${raw}" cannot be represented as exact integer paise (max 2 decimal places)`,
      400,
      'INVALID_PRICE'
    );
  }

  const [wholePart, fracPart = ''] = raw.split('.');
  const paddedFrac = fracPart.padEnd(2, '0');
  const totalStr = `${wholePart}${paddedFrac}`.replace(/^0+(?=\d)/, '');
  const result = Number(totalStr);

  if (!Number.isSafeInteger(result) || result < 0) {
    throw new AppError('Converted price exceeds safe integer range', 400, 'AMOUNT_OVERFLOW');
  }
  return result;
}

function safeAddPaise(a, b) {
  assertNonNegativeIntegerPaise(a, 'leftAmount');
  assertNonNegativeIntegerPaise(b, 'rightAmount');
  const sum = a + b;
  if (!Number.isSafeInteger(sum)) {
    throw new AppError('Integer paise addition overflow', 400, 'AMOUNT_OVERFLOW');
  }
  return sum;
}

function safeMultiplyPaise(unitPaise, quantity) {
  assertNonNegativeIntegerPaise(unitPaise, 'unitPriceInPaise');
  if (typeof quantity !== 'number' || !Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new AppError('quantity must be a positive integer', 400, 'INVALID_QUANTITY');
  }
  if (unitPaise > 0 && quantity > Math.floor(Number.MAX_SAFE_INTEGER / unitPaise)) {
    throw new AppError('Order total exceeds safe integer range', 400, 'AMOUNT_OVERFLOW');
  }
  return unitPaise * quantity;
}

function formatPaiseAsInrString(paise) {
  const safe = assertNonNegativeIntegerPaise(paise, 'amountInPaise');
  const rupees = (safe - (safe % 100)) / 100;
  const rem = safe % 100;
  return `${rupees}.${String(rem).padStart(2, '0')}`;
}

/**
 * Exact integer ceiling of 50% of order amount in paise (never under 50%).
 */
function computeMinSecurityDepositPaise(orderAmountInPaise) {
  assertPositiveIntegerPaise(orderAmountInPaise, 'orderAmountInPaise');
  return Math.floor((orderAmountInPaise + 1) / 2);
}

/**
 * Whole-rupee ceiling (>= 50% of order total) in paise so SpareBucks credits remain exact integers.
 */
function computeMinSecurityDepositWholeRupeePaise(orderAmountInPaise) {
  const minPaise = computeMinSecurityDepositPaise(orderAmountInPaise);
  const rem = minPaise % PAISE_PER_SPAREBUCK;
  const roundedUp = rem === 0 ? minPaise : minPaise + (PAISE_PER_SPAREBUCK - rem);
  return Math.min(roundedUp, orderAmountInPaise);
}

module.exports = {
  MAX_SAFE_SB,
  assertNonNegativeIntegerPaise,
  assertPositiveIntegerPaise,
  assertWholeRupeePaise,
  assertPositiveIntegerSpareBucks,
  assertNonNegativeIntegerSpareBucks,
  spareBucksToPaise,
  paiseToSpareBucksExact,
  paiseToSpareBucksFloor,
  parseInrPriceToPaise,
  safeAddPaise,
  safeMultiplyPaise,
  formatPaiseAsInrString,
  computeMinSecurityDepositPaise,
  computeMinSecurityDepositWholeRupeePaise,
};
