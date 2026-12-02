import http from 'node:http';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { createApp } from './app.js';
import { initSocketServer } from './sockets/socketServer.js';
import { closeQueues } from './jobs/queues.js';
import { startWorkers, stopWorkers } from './jobs/worker.js';

let server = null;

async function shutdown(signal, exitCode = 0) {
  logger.info(`Received ${signal}, shutting down gracefully...`);
  try {
    await stopWorkers();
    await closeQueues();
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDatabase();
    logger.info('MongoDB connection closed. Bye.');
  } catch (err) {
    logger.error('Error during graceful shutdown', { message: err.message });
    exitCode = 1;
  }
  process.exit(exitCode);
}

async function startServer() {
  try {
    await connectDatabase();
    logger.info('MongoDB connection verified');

    const app = createApp();
    server = http.createServer(app);
    initSocketServer(server);

    if (env.startWorkers) {
      await startWorkers();
    }

    server.listen(env.port, () => {
      logger.info(`CampusFix server listening on port ${env.port} (${env.nodeEnv})`);
    });

    process.on('SIGINT', () => shutdown('SIGINT', 0));
    process.on('SIGTERM', () => shutdown('SIGTERM', 0));
    process.on('unhandledRejection', (reason) => {
      logger.error('Unhandled Promise Rejection', {
        message: reason instanceof Error ? reason.message : String(reason),
      });
    });
    process.on('uncaughtException', (err) => {
      logger.error('Uncaught Exception', { message: err.message });
      void shutdown('uncaughtException', 1);
    });
  } catch (err) {
    logger.error('Failed to start server', { message: err.message });
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  }
}

startServer();
