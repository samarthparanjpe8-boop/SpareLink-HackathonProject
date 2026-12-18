const { z } = require('zod');

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

const objectIdSchema = z.string().trim().regex(OBJECT_ID_REGEX, 'Must be a valid 24-character ObjectId');

/**
 * Parses values that may arrive as JSON strings or comma-separated strings
 * when submitted via multipart/form-data.
 */
function preprocessArray(val) {
  if (val === undefined || val === null || val === '') return undefined;
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        return JSON.parse(trimmed);
      } catch (_err) {
        return val;
      }
    }
    return trimmed
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return val;
}

function preprocessJsonValue(val) {
  if (val === undefined || val === null || val === '') return undefined;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        return JSON.parse(trimmed);
      } catch (_err) {
        return val;
      }
    }
  }
  return val;
}

const coordinatesSchema = z.preprocess(
  (val) => {
    const parsed = preprocessArray(val);
    if (Array.isArray(parsed)) {
      return parsed.map((n) => Number(n));
    }
    return parsed;
  },
  z
    .tuple([
      z.number().min(-180, 'Longitude must be >= -180').max(180, 'Longitude must be <= 180'),
      z.number().min(-90, 'Latitude must be >= -90').max(90, 'Latitude must be <= 90'),
    ])
    .refine(([lng, lat]) => Number.isFinite(lng) && Number.isFinite(lat), {
      message: 'Coordinates must be valid numbers [longitude, latitude]',
    })
);

const booleanQuerySchema = z.preprocess((val) => {
  if (val === undefined || val === null || val === '') return undefined;
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    if (val.toLowerCase() === 'true' || val === '1') return true;
    if (val.toLowerCase() === 'false' || val === '0') return false;
  }
  return val;
}, z.boolean());

module.exports = {
  OBJECT_ID_REGEX,
  objectIdSchema,
  preprocessArray,
  preprocessJsonValue,
  coordinatesSchema,
  booleanQuerySchema,
};
