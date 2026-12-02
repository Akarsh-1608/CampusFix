import { ApiError } from '../utils/ApiError.js';
import {
  createNotification,
  listNotificationsByUser,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../repositories/notificationRepository.js';
import { emitToUser } from '../sockets/socketServer.js';
import { enqueueNotificationJob } from '../jobs/queues.js';

export async function dispatchNotifications({
  userIds = [],
  complaintId = null,
  type,
  title,
  message,
  excludeUserId = null,
}) {
  const uniqueRecipients = [
    ...new Set(userIds.filter((id) => Boolean(id) && id !== excludeUserId)),
  ];

  const created = [];
  for (const userId of uniqueRecipients) {
    const notification = await createNotification({
      userId,
      complaintId,
      type,
      title,
      message,
    });
    created.push(notification);
    emitToUser(userId, 'notification:new', notification);
    void enqueueNotificationJob({
      notificationId: notification.id,
      userId,
      complaintId,
      type,
      title,
    });
  }

  return created;
}

export async function getUserNotifications(userId, filters) {
  return listNotificationsByUser(userId, filters);
}

export async function markUserNotificationRead(userId, notificationId) {
  const updated = await markNotificationAsRead(notificationId, userId);
  if (!updated) {
    throw new ApiError(404, 'Notification not found', 'NOTIFICATION_NOT_FOUND');
  }
  return updated;
}

export async function markAllUserNotificationsRead(userId) {
  const updatedCount = await markAllNotificationsAsRead(userId);
  return { updatedCount };
}
