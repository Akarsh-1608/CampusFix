import { z } from 'zod';
import { OBJECT_ID_REGEX } from '../utils/constants.js';

export const createCommentSchema = z.object({
  body: z.string().trim().min(1, 'Comment cannot be empty').max(2000),
  isInternal: z.boolean().default(false),
});

export const attachmentUploadMetaSchema = z.object({
  attachmentType: z.enum(['issue', 'completion_evidence']).default('issue'),
});

export const attachmentParamSchema = z.object({
  id: z.string().regex(OBJECT_ID_REGEX, 'Invalid complaint ID format'),
  attachmentId: z.string().regex(OBJECT_ID_REGEX, 'Invalid attachment ID format'),
});
