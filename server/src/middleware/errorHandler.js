import { ApiError } from '../utils/ApiError.js';
import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`, 'NOT_FOUND'));
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      code: err.code,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  // Handle MongoDB / Mongoose constraint and cast errors safely
  if (err?.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'A record with this unique value already exists',
      code: 'DUPLICATE_RESOURCE',
    });
  }

  if (err?.name === 'ValidationError' || err?.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid reference or input data',
      code: 'BAD_REQUEST',
    });
  }

  logger.error('Unhandled server error', {
    method: req.method,
    url: req.originalUrl,
    message: err?.message,
    ...(env.isProduction ? {} : { stack: err?.stack }),
  });

  return res.status(500).json({
    success: false,
    message: env.isProduction ? 'Internal server error' : err?.message || 'Internal server error',
    code: 'INTERNAL_SERVER_ERROR',
  });
}
