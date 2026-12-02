/**
 * Wrap async Express route handlers to forward errors to centralized error middleware.
 * @param {Function} fn
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
