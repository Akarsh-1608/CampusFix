import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import { authenticate } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import {
  listUsersQuerySchema,
  updateProfileSchema,
  updateUserRoleSchema,
  userIdParamSchema,
} from '../validators/userValidators.js';

const router = Router();

router.use(authenticate);

router.get('/me', userController.getMe);
router.patch('/me', validate(updateProfileSchema), userController.updateMe);
router.get('/dashboard-summary', userController.getDashboardSummary);
router.get('/staff-workload', authorizeRoles(ROLES.ADMIN), userController.getStaffWorkload);

router.get(
  '/',
  authorizeRoles(ROLES.ADMIN),
  validate(listUsersQuerySchema, 'query'),
  userController.listUsers
);

router.patch(
  '/:id/role',
  authorizeRoles(ROLES.ADMIN),
  validate(userIdParamSchema, 'params'),
  validate(updateUserRoleSchema),
  userController.updateUserRole
);

export default router;
