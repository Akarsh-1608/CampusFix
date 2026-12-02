import * as analyticsService from '../services/analyticsService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const getOverview = asyncHandler(async (req, res) => {
  const data = await analyticsService.getOverview(req.query.days);
  return sendSuccess(res, data, 'Analytics overview retrieved');
});

export const getCategories = asyncHandler(async (_req, res) => {
  const data = await analyticsService.getCategories();
  return sendSuccess(res, data, 'Category analytics retrieved');
});

export const getResolutionTime = asyncHandler(async (req, res) => {
  const data = await analyticsService.getResolutionTime(req.query.days);
  return sendSuccess(res, data, 'Resolution time analytics retrieved');
});
