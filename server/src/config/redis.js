import Redis from 'ioredis';
import { env } from './env.js';
import { logger } from './logger.js';

export function createRedisConnection(name = 'default') {
  const client = new Redis(env.redisUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    lazyConnect: true,
  });

  client.on('connect', () => {
    logger.info(`Redis (${name}) connected`);
  });

  client.on('error', (err) => {
    logger.warn(`Redis (${name}) error`, { message: err.message });
  });

  return client;
}
