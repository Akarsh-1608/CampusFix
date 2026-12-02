import * as buildingService from '../services/buildingService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendCreated, sendSuccess } from '../utils/response.js';

function extractRequestMeta(req) {
  return {
    ipAddress: req.ip || req.socket?.remoteAddress || null,
    userAgent: req.get('user-agent') || null,
  };
}

export const listBuildings = asyncHandler(async (req, res) => {
  const buildings = await buildingService.getBuildings(req.user, req.query);
  return sendSuccess(res, buildings, 'Buildings retrieved');
});

export const createBuilding = asyncHandler(async (req, res) => {
  const building = await buildingService.createCampusBuilding(
    req.user.id,
    req.body,
    extractRequestMeta(req)
  );
  return sendCreated(res, building, 'Building created successfully');
});

export const updateBuilding = asyncHandler(async (req, res) => {
  const building = await buildingService.updateCampusBuilding(
    req.user.id,
    req.params.id,
    req.body,
    extractRequestMeta(req)
  );
  return sendSuccess(res, building, 'Building updated successfully');
});
