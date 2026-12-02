import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker } from 'bullmq';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { createRedisConnection } from '../config/redis.js';
import { closeQueues, QUEUE_NAMES, registerRepeatableJobs } from './queues.js';
import {
  processMaintenanceReportJob,
  processNotificationJob,
  processOverdueRemindersJob,
} from './processors.js';

const __filename = fileURLToPath(import.meta.url);

let workerConnection = null;
let notificationWorker = null;
let maintenanceWorker = null;

export async function startWorkers() {
  if (!env.redisEnabled || env.isTest) {
    logger.info('BullMQ workers skipped (REDIS_ENABLED is not true)');
    return false;
  }

  workerConnection = createRedisConnection('bullmq-worker');

  notificationWorker = new Worker(QUEUE_NAMES.NOTIFICATIONS, processNotificationJob, {
    connection: workerConnection,
    concurrency: 5,
  });

  maintenanceWorker = new Worker(
    QUEUE_NAMES.MAINTENANCE,
    async (job) => {
      if (job.name === 'check-overdue-complaints') {
        return processOverdueRemindersJob();
      }
      if (job.name === 'generate-maintenance-report') {
        return processMaintenanceReportJob();
      }
      return null;
    },
    {
      connection: workerConnection,
      concurrency: 2,
    }
  );

  notificationWorker.on('failed', (job, err) => {
    logger.error('Notification job failed', { jobId: job?.id, message: err.message });
  });

  maintenanceWorker.on('failed', (job, err) => {
    logger.error('Maintenance job failed', { jobId: job?.id, message: err.message });
  });

  await registerRepeatableJobs();
  logger.info('BullMQ background workers started');
  return true;
}

export async function stopWorkers() {
  await Promise.all([
    notificationWorker?.close().catch(() => {}),
    maintenanceWorker?.close().catch(() => {}),
    workerConnection?.quit().catch(() => {}),
    closeQueues(),
  ]);
  notificationWorker = null;
  maintenanceWorker = null;
  workerConnection = null;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  connectDatabase()
    .then(() => startWorkers())
    .then(async (started) => {
      if (!started) {
        logger.warn('Worker exiting because REDIS_ENABLED is false');
        await disconnectDatabase();
        process.exit(0);
      }
      const shutdown = async () => {
        await stopWorkers();
        await disconnectDatabase();
        process.exit(0);
      };
      process.on('SIGINT', shutdown);
      process.on('SIGTERM', shutdown);
      return undefined;
    })
    .catch(async (err) => {
      logger.error('Worker failed to start', { message: err.message });
      await disconnectDatabase().catch(() => {});
      process.exit(1);
    });
}
