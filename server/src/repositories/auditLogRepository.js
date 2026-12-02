import { AuditLog } from '../models/AuditLog.js';
import { User } from '../models/User.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function createAuditLog({
  actorId = null,
  action,
  entityType,
  entityId = null,
  metadata = {},
  ipAddress = null,
  userAgent = null,
}) {
  const doc = await AuditLog.create({
    actorId: actorId || null,
    action,
    entityType,
    entityId: entityId || null,
    metadata,
    ipAddress,
    userAgent,
  });

  return {
    id: String(doc._id),
    actorId: doc.actorId ? String(doc.actorId) : null,
    action: doc.action,
    entityType: doc.entityType,
    entityId: doc.entityId ? String(doc.entityId) : null,
    metadata: doc.metadata || {},
    createdAt: doc.createdAt,
  };
}

export async function listAuditLogs({
  page = 1,
  limit = 25,
  action,
  entityType,
  search,
} = {}) {
  const filter = {};

  if (action) {
    filter.action = action;
  }

  if (entityType) {
    filter.entityType = entityType;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    const matchingUsers = await User.find({
      $or: [{ fullName: regex }, { email: regex }],
    })
      .select('_id')
      .lean();
    const matchingUserIds = matchingUsers.map((u) => u._id);

    filter.$or = [
      { action: regex },
      { entityType: regex },
      ...(matchingUserIds.length > 0 ? [{ actorId: { $in: matchingUserIds } }] : []),
    ];
  }

  const skip = (page - 1) * limit;

  const [total, docs] = await Promise.all([
    AuditLog.countDocuments(filter),
    AuditLog.find(filter)
      .populate('actorId', 'fullName email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
  ]);

  return {
    items: docs.map((row) => {
      const actor = row.actorId && typeof row.actorId === 'object' ? row.actorId : null;
      return {
        id: String(row._id),
        actorId: actor ? String(actor._id) : row.actorId ? String(row.actorId) : null,
        actorName: actor?.fullName || 'System',
        actorEmail: actor?.email || null,
        actorRole: actor?.role || 'system',
        action: row.action,
        entityType: row.entityType,
        entityId: row.entityId ? String(row.entityId) : null,
        metadata: row.metadata || {},
        ipAddress: row.ipAddress ?? null,
        createdAt: row.createdAt,
      };
    }),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}
