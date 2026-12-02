import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from './logger.js';

let listenersBound = false;

function bindConnectionListeners() {
  if (listenersBound) return;
  listenersBound = true;

  mongoose.connection.on('connected', () => {
    logger.info('MongoDB connection established');
  });

  mongoose.connection.on('error', (err) => {
    logger.error('MongoDB connection error', { message: err.message });
  });

  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB disconnected');
  });
}

export async function connectDatabase() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  bindConnectionListeners();

  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI is not configured');
  }

  await mongoose.connect(env.mongodbUri, {
    serverSelectionTimeoutMS: 10000,
    maxPoolSize: 20,
  });

  return mongoose.connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

export async function testConnection() {
  if (mongoose.connection.readyState !== 1) {
    await connectDatabase();
  }
  await mongoose.connection.db.admin().ping();
  return true;
}
