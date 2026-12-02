import { Complaint } from '../models/Complaint.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { logger } from '../config/logger.js';
import { createNotification } from '../repositories/notificationRepository.js';
import { createAuditLog } from '../repositories/auditLogRepository.js';
import { emitToUser } from '../sockets/socketServer.js';

export async function processNotificationJob(job) {
  const { notificationId, userId, type, title } = job.data || {};
  logger.info('Processed async notification job', {
    jobId: job.id,
    notificationId,
    userId,
    type,
    title,
  });
  return { delivered: true, notificationId };
}

export async function processOverdueRemindersJob() {
  const now = new Date();
  const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const overdueComplaints = await Complaint.find({
    dueAt: { $ne: null, $lt: now },
    status: { $nin: ['Resolved', 'Closed'] },
  })
    .select('_id ticketNumber title assignedTo dueAt')
    .lean();

  if (overdueComplaints.length === 0) {
    return { remindedCount: 0 };
  }

  const recentReminderIds = await Notification.distinct('complaintId', {
    complaintId: { $in: overdueComplaints.map((c) => c._id) },
    type: 'OVERDUE_REMINDER',
    createdAt: { $gte: twentyFourHoursAgo },
  });
  const recentlyRemindedSet = new Set(recentReminderIds.map(String));

  const toRemind = overdueComplaints.filter((c) => !recentlyRemindedSet.has(String(c._id)));
  if (toRemind.length === 0) {
    return { remindedCount: 0 };
  }

  const adminDocs = await User.find({ role: 'admin', isActive: true }).select('_id').lean();
  const adminIds = adminDocs.map((a) => String(a._id));

  let remindedCount = 0;

  for (const complaint of toRemind) {
    const recipients = complaint.assignedTo
      ? [String(complaint.assignedTo)]
      : adminIds;

    for (const userId of recipients) {
      const notification = await createNotification({
        userId,
        complaintId: String(complaint._id),
        type: 'OVERDUE_REMINDER',
        title: `Overdue reminder: ${complaint.ticketNumber}`,
        message: `"${complaint.title}" has exceeded its target resolution deadline.`,
      });
      emitToUser(userId, 'notification:new', notification);
    }

    remindedCount += 1;
  }

  logger.info('Overdue reminders job completed', { remindedCount });
  return { remindedCount };
}

export async function processMaintenanceReportJob() {
  const now = new Date();
  const [row] = await Complaint.aggregate([
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        open_count: {
          $sum: {
            $cond: [{ $not: [{ $in: ['$status', ['Resolved', 'Closed']] }] }, 1, 0],
          },
        },
        resolved_count: {
          $sum: { $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0] },
        },
        overdue_count: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $ne: ['$dueAt', null] },
                  { $lt: ['$dueAt', now] },
                  { $not: [{ $in: ['$status', ['Resolved', 'Closed']] }] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);

  const snapshot = row
    ? {
        total: row.total,
        open_count: row.open_count,
        resolved_count: row.resolved_count,
        overdue_count: row.overdue_count,
      }
    : { total: 0, open_count: 0, resolved_count: 0, overdue_count: 0 };

  await createAuditLog({
    actorId: null,
    action: 'SCHEDULED_MAINTENANCE_REPORT',
    entityType: 'system',
    metadata: {
      generatedAt: new Date().toISOString(),
      snapshot,
    },
  });

  logger.info('Scheduled maintenance report generated', { snapshot });
  return snapshot;
}
