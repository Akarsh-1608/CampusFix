import * as notificationService from '../services/notificationService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const result = await notificationService.getUserNotifications(req.user.id, req.query);
  return sendSuccess(
    res,
    result.items,
    'Notifications retrieved',
    200,
    {
      unreadCount: result.unreadCount,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    }
  );
});

export const markAsRead = asyncHandler(async (req, res) => {
  const updated = await notificationService.markUserNotificationRead(req.user.id, req.params.id);
  return sendSuccess(res, updated, 'Notification marked as read');
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllUserNotificationsRead(req.user.id);
  return sendSuccess(res, result, 'All notifications marked as read');
});
