import { z } from 'zod';
import { OBJECT_ID_REGEX } from '../utils/constants.js';

export const listNotificationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  unreadOnly: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
});

export const notificationIdParamSchema = z.object({
  id: z.string().regex(OBJECT_ID_REGEX, 'Invalid notification ID format'),
});
