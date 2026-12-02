import { ApiError } from '../utils/ApiError.js';

/**
 * Enforce role-based access control on backend routes.
 * @param {...string} allowedRoles
 */
export function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required', 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action', 'FORBIDDEN'));
    }
    return next();
  };
}
