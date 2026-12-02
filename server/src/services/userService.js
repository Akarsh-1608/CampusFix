import { ApiError } from '../utils/ApiError.js';
import { ROLES } from '../utils/constants.js';
import {
  findUserById,
  listStaffWithWorkload,
  listUsers,
  toPublicUser,
  updateUserProfile,
  updateUserRoleAndStatus,
} from '../repositories/userRepository.js';
import { createAuditLog } from '../repositories/auditLogRepository.js';
import { revokeAllUserRefreshTokens } from '../repositories/refreshTokenRepository.js';
import {
  getAdminDashboardSummary,
  getStaffDashboardSummary,
  getStudentDashboardSummary,
} from '../repositories/dashboardRepository.js';

export async function getCurrentUser(userId) {
  const user = await findUserById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
  }
  return toPublicUser(user);
}

export async function updateCurrentUser(userId, fields, meta = {}) {
  const updated = await updateUserProfile(userId, fields);
  if (!updated) {
    throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
  }

  await createAuditLog({
    actorId: userId,
    action: 'USER_PROFILE_UPDATED',
    entityType: 'user',
    entityId: userId,
    metadata: { updatedFields: Object.keys(fields) },
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  return toPublicUser(updated);
}

export async function getAllUsers(filters) {
  return listUsers(filters);
}

export async function changeUserRoleOrStatus(actorId, targetUserId, updates, meta = {}) {
  if (actorId === targetUserId) {
    if (updates.role !== ROLES.ADMIN) {
      throw new ApiError(400, 'Administrators cannot demote their own role', 'SELF_ROLE_CHANGE_FORBIDDEN');
    }
    if (updates.isActive === false) {
      throw new ApiError(400, 'Administrators cannot deactivate their own account', 'SELF_DEACTIVATE_FORBIDDEN');
    }
  }

  const targetUser = await findUserById(targetUserId);
  if (!targetUser) {
    throw new ApiError(404, 'Target user not found', 'USER_NOT_FOUND');
  }

  const updated = await updateUserRoleAndStatus(targetUserId, updates);

  if (updates.isActive === false) {
    await revokeAllUserRefreshTokens(targetUserId);
  }

  await createAuditLog({
    actorId,
    action: 'USER_ROLE_UPDATED',
    entityType: 'user',
    entityId: targetUserId,
    metadata: {
      previousRole: targetUser.role,
      newRole: updated.role,
      previousActive: targetUser.isActive,
      newActive: updated.isActive,
      staffSpecialization: updated.staffSpecialization,
    },
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  return toPublicUser(updated);
}

export async function getDashboardSummaryForUser(user) {
  if (user.role === ROLES.ADMIN) {
    return getAdminDashboardSummary();
  }
  if (user.role === ROLES.STAFF) {
    return getStaffDashboardSummary(user.id);
  }
  return getStudentDashboardSummary(user.id);
}

export async function getStaffWorkloadList() {
  return listStaffWithWorkload();
}
