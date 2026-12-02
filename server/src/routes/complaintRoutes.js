import { Router } from 'express';
import * as complaintController from '../controllers/complaintController.js';
import { authenticate } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import { handleAttachmentUpload } from '../middleware/upload.js';
import { ROLES } from '../utils/constants.js';
import {
  attachmentParamSchema,
  attachmentUploadMetaSchema,
  createCommentSchema,
} from '../validators/commentValidators.js';
import {
  assignComplaintSchema,
  assignmentResponseSchema,
  complaintIdParamSchema,
  createComplaintSchema,
  listComplaintsQuerySchema,
  reopenComplaintSchema,
  transitionStatusSchema,
  updateComplaintSchema,
} from '../validators/complaintValidators.js';

const router = Router();

router.use(authenticate);

router.post(
  '/',
  authorizeRoles(ROLES.STUDENT, ROLES.ADMIN),
  validate(createComplaintSchema),
  complaintController.createComplaint
);

router.get(
  '/',
  validate(listComplaintsQuerySchema, 'query'),
  complaintController.listComplaints
);

router.get(
  '/:id',
  validate(complaintIdParamSchema, 'params'),
  complaintController.getComplaintById
);

router.patch(
  '/:id',
  validate(complaintIdParamSchema, 'params'),
  validate(updateComplaintSchema),
  complaintController.updateComplaint
);

router.post(
  '/:id/assign',
  authorizeRoles(ROLES.ADMIN),
  validate(complaintIdParamSchema, 'params'),
  validate(assignComplaintSchema),
  complaintController.assignComplaint
);

router.post(
  '/:id/assignment-response',
  authorizeRoles(ROLES.STAFF),
  validate(complaintIdParamSchema, 'params'),
  validate(assignmentResponseSchema),
  complaintController.respondAssignment
);

router.post(
  '/:id/status',
  authorizeRoles(ROLES.STAFF, ROLES.ADMIN),
  validate(complaintIdParamSchema, 'params'),
  validate(transitionStatusSchema),
  complaintController.transitionStatus
);

router.post(
  '/:id/reopen',
  authorizeRoles(ROLES.STUDENT, ROLES.ADMIN),
  validate(complaintIdParamSchema, 'params'),
  validate(reopenComplaintSchema),
  complaintController.reopenComplaint
);

router.post(
  '/:id/comments',
  validate(complaintIdParamSchema, 'params'),
  validate(createCommentSchema),
  complaintController.addComment
);

router.post(
  '/:id/attachments',
  validate(complaintIdParamSchema, 'params'),
  handleAttachmentUpload,
  validate(attachmentUploadMetaSchema),
  complaintController.uploadAttachments
);

router.get(
  '/:id/attachments/:attachmentId/file',
  validate(attachmentParamSchema, 'params'),
  complaintController.downloadAttachmentFile
);

export default router;
