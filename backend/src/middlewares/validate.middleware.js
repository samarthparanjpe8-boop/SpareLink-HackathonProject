const AppError = require('../utils/AppError');

function formatZodIssues(issues) {
  const fieldErrors = {};
  for (const issue of issues) {
    const path = issue.path.length > 0 ? issue.path.join('.') : '_root';
    if (!fieldErrors[path]) {
      fieldErrors[path] = issue.message;
    }
  }
  return fieldErrors;
}

/**
 * Validates req.params, req.query, and/or req.body against Zod schemas.
 * Accepts either { body, query, params } or a direct Zod schema (treated as body).
 */
function validate(schemas) {
  const targetSchemas =
    schemas && typeof schemas.safeParse === 'function' ? { body: schemas } : schemas || {};

  return function zodValidationMiddleware(req, _res, next) {
    const combinedErrors = {};

    for (const part of ['params', 'query', 'body']) {
      const schema = targetSchemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part]);
      if (!result.success) {
        const partErrors = formatZodIssues(result.error.issues);
        for (const [key, msg] of Object.entries(partErrors)) {
          const errorKey = part === 'body' ? key : `${part}.${key}`;
          combinedErrors[errorKey] = msg;
        }
      } else {
        req[part] = result.data;
      }
    }

    if (Object.keys(combinedErrors).length > 0) {
      return next(
        new AppError('Request validation failed', 400, 'VALIDATION_ERROR', combinedErrors)
      );
    }

    return next();
  };
}

module.exports = validate;
