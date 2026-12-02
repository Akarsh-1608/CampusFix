import { Queue } from 'bullmq';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { createRedisConnection } from '../config/redis.js';

export const QUEUE_NAMES = Object.freeze({
  NOTIFICATIONS: 'campusfix-notifications',
  MAINTENANCE: 'campusfix-maintenance',
});

let sharedConnection = null;
let notificationsQueue = null;
let maintenanceQueue = null;

function ensureQueues() {
  if (!env.redisEnabled || env.isTest) {
    return false;
  }

  if (!sharedConnection) {
    sharedConnection = createRedisConnection('bullmq-producer');
  }

  if (!notificationsQueue) {
    notificationsQueue = new Queue(QUEUE_NAMES.NOTIFICATIONS, {
      connection: sharedConnection,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: 200,
        removeOnFail: 500,
      },
    });
  }

  if (!maintenanceQueue) {
    maintenanceQueue = new Queue(QUEUE_NAMES.MAINTENANCE, {
      connection: sharedConnection,
      defaultJobOptions: {
        attempts: 2,
        removeOnComplete: 50,
        removeOnFail: 100,
      },
    });
  }

  return true;
}

export async function enqueueNotificationJob(payload) {
  if (!ensureQueues()) {
    return false;
  }
  try {
    await notificationsQueue.add('dispatch-notification', payload);
    return true;
  } catch (err) {
    logger.warn('Failed to enqueue notification job', { message: err.message });
    return false;
  }
}

export async function registerRepeatableJobs() {
  if (!ensureQueues()) {
    return false;
  }

  await maintenanceQueue.upsertJobScheduler(
    'overdue-reminders-hourly',
    { pattern: '0 * * * *' },
    {
      name: 'check-overdue-complaints',
      data: {},
    }
  );

  await maintenanceQueue.upsertJobScheduler(
    'daily-maintenance-report',
    { pattern: '0 8 * * *' },
    {
      name: 'generate-maintenance-report',
      data: {},
    }
  );

  logger.info('BullMQ repeatable maintenance jobs registered');
  return true;
}

export async function closeQueues() {
  await Promise.all([
    notificationsQueue?.close().catch(() => {}),
    maintenanceQueue?.close().catch(() => {}),
    sharedConnection?.quit().catch(() => {}),
  ]);
  notificationsQueue = null;
  maintenanceQueue = null;
  sharedConnection = null;
}
