import { z } from 'zod';
import { BUILDING_TYPES, OBJECT_ID_REGEX } from '../utils/constants.js';

export const createBuildingSchema = z.object({
  name: z.string().trim().min(2, 'Building name is required').max(150),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, 'Building code must be at least 2 characters')
    .max(30)
    .regex(/^[A-Z0-9_-]+$/, 'Building code can only contain letters, numbers, hyphens, and underscores'),
  type: z.enum(BUILDING_TYPES),
  floors: z.coerce.number().int().min(1).max(100).default(1),
  locationDescription: z.string().trim().max(500).optional().nullable(),
});

export const updateBuildingSchema = z.object({
  name: z.string().trim().min(2).max(150).optional(),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(2)
    .max(30)
    .regex(/^[A-Z0-9_-]+$/, 'Building code can only contain letters, numbers, hyphens, and underscores')
    .optional(),
  type: z.enum(BUILDING_TYPES).optional(),
  floors: z.coerce.number().int().min(1).max(100).optional(),
  locationDescription: z.string().trim().max(500).optional().nullable(),
  isActive: z.boolean().optional(),
});

export const listBuildingsQuerySchema = z.object({
  type: z.enum(BUILDING_TYPES).optional(),
  search: z.string().trim().max(120).optional(),
  includeInactive: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
});

export const buildingIdParamSchema = z.object({
  id: z.string().regex(OBJECT_ID_REGEX, 'Invalid building ID format'),
});
