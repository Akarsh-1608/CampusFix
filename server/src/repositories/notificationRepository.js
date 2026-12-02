import { Notification } from '../models/Notification.js';

export function toNotificationDto(doc) {
  if (!doc) return null;
  return {
    id: String(doc._id || doc.id),
    userId: String(doc.userId),
    complaintId: doc.complaintId ? String(doc.complaintId) : null,
    type: doc.type,
    title: doc.title,
    message: doc.message,
    isRead: doc.isRead,
    readAt: doc.readAt ?? null,
    createdAt: doc.createdAt,
  };
}

export async function createNotification({ userId, complaintId = null, type, title, message }) {
  const created = await Notification.create({
    userId,
    complaintId: complaintId || null,
    type,
    title,
    message,
  });
  return toNotificationDto(created.toObject());
}

export async function listNotificationsByUser(userId, { page = 1, limit = 20, unreadOnly = false }) {
  const filter = { userId };
  if (unreadOnly) {
    filter.isRead = false;
  }

  const skip = (page - 1) * limit;

  const [total, unreadCount, docs] = await Promise.all([
    Notification.countDocuments(filter),
    Notification.countDocuments({ userId, isRead: false }),
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
  ]);

  return {
    items: docs.map(toNotificationDto),
    unreadCount,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function markNotificationAsRead(notificationId, userId) {
  const existing = await Notification.findOne({ _id: notificationId, userId }).lean();
  if (!existing) return null;

  if (existing.isRead) {
    return toNotificationDto(existing);
  }

  const updated = await Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { $set: { isRead: true, readAt: new Date() } },
    { new: true }
  ).lean();

  return toNotificationDto(updated);
}

export async function markAllNotificationsAsRead(userId) {
  const res = await Notification.updateMany(
    { userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );
  return res.modifiedCount || 0;
}
