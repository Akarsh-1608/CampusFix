import { Router } from 'express';
import * as auditLogController from '../controllers/auditLogController.js';
import { authenticate } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import { listAuditLogsQuerySchema } from '../validators/analyticsValidators.js';

const router = Router();

router.use(authenticate, authorizeRoles(ROLES.ADMIN));

router.get('/', validate(listAuditLogsQuerySchema, 'query'), auditLogController.getAuditLogs);

export default router;
