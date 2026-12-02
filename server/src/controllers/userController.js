import * as userService from '../services/userService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

function extractRequestMeta(req) {
  return {
    ipAddress: req.ip || req.socket?.remoteAddress || null,
    userAgent: req.get('user-agent') || null,
  };
}

export const getMe = asyncHandler(async (req, res) => {
  const user = await userService.getCurrentUser(req.user.id);
  return sendSuccess(res, user, 'User profile retrieved');
});

export const updateMe = asyncHandler(async (req, res) => {
  const updated = await userService.updateCurrentUser(
    req.user.id,
    req.body,
    extractRequestMeta(req)
  );
  return sendSuccess(res, updated, 'Profile updated successfully');
});

export const listUsers = asyncHandler(async (req, res) => {
  const result = await userService.getAllUsers(req.query);
  return sendSuccess(
    res,
    result.items,
    'Users retrieved',
    200,
    {
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    }
  );
});

export const updateUserRole = asyncHandler(async (req, res) => {
  const updated = await userService.changeUserRoleOrStatus(
    req.user.id,
    req.params.id,
    req.body,
    extractRequestMeta(req)
  );
  return sendSuccess(res, updated, 'User role updated successfully');
});

export const getDashboardSummary = asyncHandler(async (req, res) => {
  const summary = await userService.getDashboardSummaryForUser(req.user);
  return sendSuccess(res, summary, 'Dashboard summary retrieved');
});

export const getStaffWorkload = asyncHandler(async (_req, res) => {
  const staff = await userService.getStaffWorkloadList();
  return sendSuccess(res, staff, 'Staff workload retrieved');
});
