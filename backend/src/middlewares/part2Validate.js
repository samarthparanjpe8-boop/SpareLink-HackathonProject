const { Part2Error } = require('../utils/part2Helpers');

/**
 * Zod validation middleware dedicated to Part 2 routes to avoid colliding
 * with Part 1's validate.middleware.js.
 */
function validatePart2(schemas = {}) {
  return (req, res, next) => {
    const fieldErrors = {};

    for (const target of ['params', 'query', 'body']) {
      if (!schemas[target]) continue;

      const parsed = schemas[target].safeParse(req[target]);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          const key = issue.path.length ? `${target}.${issue.path.join('.')}` : target;
          fieldErrors[key] = issue.message;
        }
      } else {
        req[target] = parsed.data;
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      return next(new Part2Error('Validation failed.', 400, 'VALIDATION_ERROR', fieldErrors));
    }

    return next();
  };
}

module.exports = {
  validatePart2,
};
