import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { findUserById } from '../repositories/userRepository.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Authenticate requests using Bearer JWT access token.
 */
export const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtAccessSecret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Access token expired', 'TOKEN_EXPIRED');
    }
    throw new ApiError(401, 'Invalid access token', 'INVALID_TOKEN');
  }

  const user = await findUserById(payload.sub);
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Account is inactive or no longer exists', 'UNAUTHORIZED');
  }

  req.user = {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    department: user.department,
    hostel: user.hostel,
    phone: user.phone,
    studentId: user.studentId,
    staffSpecialization: user.staffSpecialization,
    isActive: user.isActive,
  };

  next();
});
