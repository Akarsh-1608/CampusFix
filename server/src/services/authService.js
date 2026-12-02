import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import {
  createUser,
  findUserByEmail,
  findUserById,
  toPublicUser,
} from '../repositories/userRepository.js';
import {
  createRefreshToken,
  findRefreshTokenByHash,
  revokeAllUserRefreshTokens,
  revokeRefreshToken,
} from '../repositories/refreshTokenRepository.js';
import { createAuditLog } from '../repositories/auditLogRepository.js';
import { ROLES } from '../utils/constants.js';

const BCRYPT_ROUNDS = 12;

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function parseDurationMs(durationStr) {
  const match = /^(\d+)([smhd])$/.exec(durationStr);
  if (!match) {
    return 7 * 24 * 60 * 60 * 1000;
  }
  const value = Number.parseInt(match[1], 10);
  const unit = match[2];
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return value * multipliers[unit];
}

function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      email: user.email,
    },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpiresIn }
  );
}

function signRefreshToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      jti: crypto.randomUUID(),
      type: 'refresh',
    },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn }
  );
}

async function issueTokenPair(user, meta) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const tokenHash = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + parseDurationMs(env.jwtRefreshExpiresIn));

  await createRefreshToken({
    userId: user.id,
    tokenHash,
    expiresAt,
    createdByIp: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  return { accessToken, refreshToken, tokenHash };
}

export async function registerUser(input, meta = {}) {
  const existing = await findUserByEmail(input.email);
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists', 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  const createdUser = await createUser({
    fullName: input.fullName,
    email: input.email,
    passwordHash,
    role: ROLES.STUDENT,
    department: input.department || null,
    hostel: input.hostel || null,
    phone: input.phone || null,
    studentId: input.studentId || null,
  });

  const { accessToken, refreshToken } = await issueTokenPair(createdUser, meta);

  await createAuditLog({
    actorId: createdUser.id,
    action: 'USER_REGISTERED',
    entityType: 'user',
    entityId: createdUser.id,
    metadata: { role: createdUser.role },
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  return {
    user: toPublicUser(createdUser),
    accessToken,
    refreshToken,
  };
}

export async function loginUser(input, meta = {}) {
  const userRow = await findUserByEmail(input.email);
  if (!userRow) {
    throw new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  }

  if (!userRow.isActive) {
    throw new ApiError(403, 'This account has been deactivated. Contact an administrator.', 'ACCOUNT_INACTIVE');
  }

  const passwordMatches = await bcrypt.compare(input.password, userRow.passwordHash);
  if (!passwordMatches) {
    throw new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const { accessToken, refreshToken } = await issueTokenPair(userRow, meta);

  await createAuditLog({
    actorId: userRow.id,
    action: 'USER_LOGGED_IN',
    entityType: 'user',
    entityId: userRow.id,
    metadata: { role: userRow.role },
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  return {
    user: toPublicUser(userRow),
    accessToken,
    refreshToken,
  };
}

export async function refreshSession(rawRefreshToken, meta = {}) {
  if (!rawRefreshToken) {
    throw new ApiError(401, 'Refresh token is required', 'MISSING_REFRESH_TOKEN');
  }

  let decoded;
  try {
    decoded = jwt.verify(rawRefreshToken, env.jwtRefreshSecret);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token', 'INVALID_REFRESH_TOKEN');
  }

  if (decoded.type !== 'refresh' || !decoded.sub) {
    throw new ApiError(401, 'Invalid refresh token payload', 'INVALID_REFRESH_TOKEN');
  }

  const presentedHash = hashToken(rawRefreshToken);

  const storedToken = await findRefreshTokenByHash(presentedHash);
  if (!storedToken) {
    throw new ApiError(401, 'Refresh token not recognized', 'INVALID_REFRESH_TOKEN');
  }

  if (storedToken.revokedAt) {
    await revokeAllUserRefreshTokens(storedToken.userId);
    throw new ApiError(401, 'Refresh token reuse detected. Please log in again.', 'TOKEN_REUSE_DETECTED');
  }

  if (new Date(storedToken.expiresAt).getTime() <= Date.now()) {
    await revokeRefreshToken(presentedHash, null);
    throw new ApiError(401, 'Refresh token has expired', 'REFRESH_TOKEN_EXPIRED');
  }

  const userRow = await findUserById(storedToken.userId);
  if (!userRow || !userRow.isActive) {
    await revokeRefreshToken(presentedHash, null);
    throw new ApiError(401, 'Account is inactive or unavailable', 'UNAUTHORIZED');
  }

  const { accessToken, refreshToken, tokenHash: newHash } = await issueTokenPair(userRow, meta);
  await revokeRefreshToken(presentedHash, newHash);

  return {
    user: toPublicUser(userRow),
    accessToken,
    refreshToken,
  };
}

export async function logoutUser(rawRefreshToken, meta = {}) {
  if (!rawRefreshToken) {
    return;
  }

  const presentedHash = hashToken(rawRefreshToken);
  const storedToken = await findRefreshTokenByHash(presentedHash);
  if (!storedToken) {
    return;
  }

  await revokeRefreshToken(presentedHash, null);

  await createAuditLog({
    actorId: storedToken.userId,
    action: 'USER_LOGGED_OUT',
    entityType: 'user',
    entityId: storedToken.userId,
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });
}
