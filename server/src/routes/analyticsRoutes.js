import { Router } from 'express';
import * as analyticsController from '../controllers/analyticsController.js';
import { authenticate } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import { analyticsQuerySchema } from '../validators/analyticsValidators.js';

const router = Router();

router.use(authenticate, authorizeRoles(ROLES.ADMIN));

router.get(
  '/overview',
  validate(analyticsQuerySchema, 'query'),
  analyticsController.getOverview
);
router.get('/categories', analyticsController.getCategories);
router.get(
  '/resolution-time',
  validate(analyticsQuerySchema, 'query'),
  analyticsController.getResolutionTime
);

export default router;
