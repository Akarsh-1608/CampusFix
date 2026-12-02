import { ApiError } from '../utils/ApiError.js';

/**
 * Validate req.body, req.query, or req.params using a Zod schema.
 * Strips unknown keys to prevent mass-assignment vulnerabilities.
 * @param {import('zod').ZodTypeAny} schema
 * @param {'body'|'query'|'params'} [target='body']
 */
export function validate(schema, target = 'body') {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req[target]);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new ApiError(400, 'Validation failed', 'VALIDATION_ERROR', details));
    }
    req[target] = parsed.data;
    return next();
  };
}
