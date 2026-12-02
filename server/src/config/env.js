import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const isTest = process.env.NODE_ENV === 'test';
const isProduction = process.env.NODE_ENV === 'production';

const accessSecret =
  process.env.JWT_ACCESS_SECRET ||
  process.env.JWT_SECRET ||
  (isTest ? 'test-access-secret-key-min-32-chars!!' : '');

const refreshSecret =
  process.env.JWT_REFRESH_SECRET ||
  process.env.JWT_SECRET ||
  (isTest ? 'test-refresh-secret-key-min-32-chars!' : '');

if (!isTest) {
  if (!process.env.MONGODB_URI) {
    if (isProduction) {
      throw new Error('[env] Fatal: MONGODB_URI must be set in production.');
    }
    console.warn('[env] Warning: MONGODB_URI is not set in environment variables.');
  }

  if (!accessSecret) {
    if (isProduction) {
      throw new Error('[env] Fatal: JWT_ACCESS_SECRET must be set in production.');
    }
    console.warn('[env] Warning: JWT_ACCESS_SECRET is not set in environment variables.');
  }

  if (!refreshSecret) {
    if (isProduction) {
      throw new Error('[env] Fatal: JWT_REFRESH_SECRET must be set in production.');
    }
    console.warn('[env] Warning: JWT_REFRESH_SECRET is not set in environment variables.');
  }

  if (isProduction) {
    for (const [key, val] of [
      ['JWT_ACCESS_SECRET', accessSecret],
      ['JWT_REFRESH_SECRET', refreshSecret],
    ]) {
      if (val.length < 32 || val.includes('change_this_')) {
        throw new Error(
          `[env] Fatal: ${key} must be a strong random secret (at least 32 characters) in production.`
        );
      }
    }
  }
}

const rawClientUrls = process.env.CLIENT_URL || 'http://localhost:5173';
const allowedOrigins = rawClientUrls
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  isTest,
  port: Number.parseInt(process.env.PORT || '5000', 10),
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campusfix',
  jwtAccessSecret: accessSecret,
  jwtRefreshSecret: refreshSecret,
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  clientUrl: allowedOrigins[0] || 'http://localhost:5173',
  allowedOrigins,
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  rateLimitWindowMs: Number.parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
  rateLimitMax: Number.parseInt(process.env.RATE_LIMIT_MAX || '200', 10),
  authRateLimitMax: Number.parseInt(process.env.AUTH_RATE_LIMIT_MAX || '20', 10),
  redisEnabled: process.env.REDIS_ENABLED === 'true',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  startWorkers: process.env.START_WORKERS === 'true',
};
