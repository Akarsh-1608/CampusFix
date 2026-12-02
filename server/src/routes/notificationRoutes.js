import { Router } from 'express';
import * as notificationController from '../controllers/notificationController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  listNotificationsQuerySchema,
  notificationIdParamSchema,
} from '../validators/notificationValidators.js';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  validate(listNotificationsQuerySchema, 'query'),
  notificationController.listNotifications
);

router.patch('/read-all', notificationController.markAllAsRead);

router.patch(
  '/:id/read',
  validate(notificationIdParamSchema, 'params'),
  notificationController.markAsRead
);

export default router;
