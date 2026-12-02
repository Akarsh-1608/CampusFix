import { RefreshToken } from '../models/RefreshToken.js';

function toRefreshTokenDto(doc) {
  if (!doc) return null;
  return {
    id: String(doc._id),
    userId: String(doc.userId),
    tokenHash: doc.tokenHash,
    expiresAt: doc.expiresAt,
    revokedAt: doc.revokedAt,
    replacedByTokenHash: doc.replacedByTokenHash,
    createdAt: doc.createdAt,
  };
}

export async function createRefreshToken({
  userId,
  tokenHash,
  expiresAt,
  createdByIp = null,
  userAgent = null,
}) {
  const created = await RefreshToken.create({
    userId,
    tokenHash,
    expiresAt,
    createdByIp,
    userAgent,
  });
  return toRefreshTokenDto(created.toObject());
}

export async function findRefreshTokenByHash(tokenHash) {
  const doc = await RefreshToken.findOne({ tokenHash }).lean();
  return toRefreshTokenDto(doc);
}

export async function revokeRefreshToken(tokenHash, replacedByTokenHash = null) {
  const update = {
    revokedAt: new Date(),
  };
  if (replacedByTokenHash) {
    update.replacedByTokenHash = replacedByTokenHash;
  }

  await RefreshToken.updateOne(
    { tokenHash, revokedAt: null },
    { $set: update }
  );
}

export async function revokeAllUserRefreshTokens(userId) {
  await RefreshToken.updateMany(
    { userId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}
