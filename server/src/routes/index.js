import { Router } from 'express';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import buildingRoutes from './buildingRoutes.js';
import complaintRoutes from './complaintRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import analyticsRoutes from './analyticsRoutes.js';
import auditLogRoutes from './auditLogRoutes.js';
import { sendSuccess } from '../utils/response.js';
import { testConnection } from '../config/database.js';

const router = Router();

router.get('/health', async (_req, res, next) => {
  try {
    await testConnection();
    return sendSuccess(res, { status: 'ok', database: 'connected' }, 'CampusFix API is healthy');
  } catch (err) {
    return next(err);
  }
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/buildings', buildingRoutes);
router.use('/complaints', complaintRoutes);
router.use('/notifications', notificationRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/audit-logs', auditLogRoutes);

export default router;
