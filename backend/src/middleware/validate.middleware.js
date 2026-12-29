import { ApiError } from '../utils/apiError.js';

/**
 * Validates request body/query/params using a Zod schema.
 */
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req[source]);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return next(ApiError.badRequest('Validation failed.', details, 'VALIDATION_ERROR'));
    }
    req[source] = parsed.data;
    return next();
  };
}
