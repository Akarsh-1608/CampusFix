import { Router } from 'express';
import * as buildingController from '../controllers/buildingController.js';
import { authenticate } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import {
  buildingIdParamSchema,
  createBuildingSchema,
  listBuildingsQuerySchema,
  updateBuildingSchema,
} from '../validators/buildingValidators.js';

const router = Router();

router.use(authenticate);

router.get('/', validate(listBuildingsQuerySchema, 'query'), buildingController.listBuildings);

router.post(
  '/',
  authorizeRoles(ROLES.ADMIN),
  validate(createBuildingSchema),
  buildingController.createBuilding
);

router.patch(
  '/:id',
  authorizeRoles(ROLES.ADMIN),
  validate(buildingIdParamSchema, 'params'),
  validate(updateBuildingSchema),
  buildingController.updateBuilding
);

export default router;
