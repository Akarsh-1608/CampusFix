import { z } from 'zod';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  OBJECT_ID_REGEX,
} from '../utils/constants.js';

const ALL_STATUSES = Object.values(COMPLAINT_STATUSES);

export const complaintIdParamSchema = z.object({
  id: z.string().regex(OBJECT_ID_REGEX, 'Invalid complaint ID format'),
});

export const createComplaintSchema = z
  .object({
    title: z.string().trim().min(5, 'Title must be at least 5 characters').max(200),
    description: z.string().trim().min(10, 'Description must be at least 10 characters').max(4000),
    category: z.enum(COMPLAINT_CATEGORIES),
    buildingId: z.string().regex(OBJECT_ID_REGEX, 'Please select a valid building').optional().nullable(),
    buildingName: z
      .string()
      .trim()
      .min(2, 'Building name must be at least 2 characters')
      .max(120)
      .optional()
      .nullable(),
    hostelOrDepartment: z.string().trim().max(120).optional().nullable(),
    floor: z.string().trim().max(30).optional().nullable(),
    roomNumber: z.string().trim().max(30).optional().nullable(),
    priority: z.enum(COMPLAINT_PRIORITIES).default('Medium'),
  })
  .refine((data) => Boolean(data.buildingId || data.buildingName), {
    message: 'Please enter a building name',
    path: ['buildingName'],
  });

export const updateComplaintSchema = z.object({
  title: z.string().trim().min(5).max(200).optional(),
  description: z.string().trim().min(10).max(4000).optional(),
  category: z.enum(COMPLAINT_CATEGORIES).optional(),
  buildingId: z.string().regex(OBJECT_ID_REGEX).optional().nullable(),
  buildingName: z.string().trim().min(2).max(120).optional().nullable(),
  hostelOrDepartment: z.string().trim().max(120).optional().nullable(),
  floor: z.string().trim().max(30).optional().nullable(),
  roomNumber: z.string().trim().max(30).optional().nullable(),
  priority: z.enum(COMPLAINT_PRIORITIES).optional(),
  dueAt: z.string().datetime({ offset: true }).optional().nullable(),
});

export const listComplaintsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(15),
  status: z.enum(ALL_STATUSES).optional(),
  category: z.enum(COMPLAINT_CATEGORIES).optional(),
  priority: z.enum(COMPLAINT_PRIORITIES).optional(),
  buildingId: z.string().regex(OBJECT_ID_REGEX).optional(),
  assignedTo: z.string().regex(OBJECT_ID_REGEX).optional(),
  overdue: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
  search: z.string().trim().max(150).optional(),
  sortBy: z.enum(['created_at', 'updated_at', 'priority', 'due_at']).default('created_at'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const assignComplaintSchema = z.object({
  staffId: z.string().regex(OBJECT_ID_REGEX, 'Please select a valid maintenance staff member'),
  dueAt: z.string().datetime({ offset: true }).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const assignmentResponseSchema = z
  .object({
    decision: z.enum(['accepted', 'rejected']),
    reason: z.string().trim().max(1000).optional().nullable(),
  })
  .refine(
    (data) => data.decision !== 'rejected' || (data.reason && data.reason.trim().length >= 5),
    {
      message: 'Please provide a rejection reason of at least 5 characters',
      path: ['reason'],
    }
  );

export const transitionStatusSchema = z.object({
  status: z.enum(ALL_STATUSES),
  note: z.string().trim().max(1000).optional().nullable(),
  resolutionNotes: z.string().trim().max(3000).optional().nullable(),
});

export const reopenComplaintSchema = z.object({
  reason: z.string().trim().min(5, 'Please explain why the issue needs to be reopened').max(1000),
});
