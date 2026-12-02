import { z } from 'zod';
import { ROLE_VALUES, OBJECT_ID_REGEX } from '../utils/constants.js';

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  department: z.string().trim().max(120).optional().nullable(),
  hostel: z.string().trim().max(120).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  studentId: z.string().trim().max(50).optional().nullable(),
});

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  role: z.enum(ROLE_VALUES).optional(),
  search: z.string().trim().max(120).optional(),
  isActive: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(ROLE_VALUES),
  isActive: z.boolean().optional(),
  staffSpecialization: z.string().trim().max(100).optional().nullable(),
});

export const userIdParamSchema = z.object({
  id: z.string().regex(OBJECT_ID_REGEX, 'Invalid user ID format'),
});
