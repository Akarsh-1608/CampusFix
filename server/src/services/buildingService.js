import { ApiError } from '../utils/ApiError.js';
import { ROLES } from '../utils/constants.js';
import {
  createBuilding,
  findBuildingByCode,
  findBuildingById,
  listBuildings,
  toBuildingDto,
  updateBuilding,
} from '../repositories/buildingRepository.js';
import { createAuditLog } from '../repositories/auditLogRepository.js';

export async function getBuildings(user, filters) {
  const includeInactive = user.role === ROLES.ADMIN ? Boolean(filters.includeInactive) : false;
  return listBuildings({
    type: filters.type,
    search: filters.search,
    includeInactive,
  });
}

export async function createCampusBuilding(actorId, input, meta = {}) {
  const existing = await findBuildingByCode(input.code);
  if (existing) {
    throw new ApiError(409, 'A building with this code already exists', 'BUILDING_CODE_EXISTS');
  }

  const created = await createBuilding(input);

  await createAuditLog({
    actorId,
    action: 'BUILDING_CREATED',
    entityType: 'building',
    entityId: created.id,
    metadata: { code: created.code, name: created.name, type: created.type },
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  return toBuildingDto(created);
}

export async function updateCampusBuilding(actorId, buildingId, updates, meta = {}) {
  const existing = await findBuildingById(buildingId);
  if (!existing) {
    throw new ApiError(404, 'Building not found', 'BUILDING_NOT_FOUND');
  }

  if (updates.code && updates.code.toUpperCase() !== existing.code) {
    const conflict = await findBuildingByCode(updates.code);
    if (conflict) {
      throw new ApiError(409, 'A building with this code already exists', 'BUILDING_CODE_EXISTS');
    }
  }

  const updated = await updateBuilding(buildingId, updates);

  await createAuditLog({
    actorId,
    action: 'BUILDING_UPDATED',
    entityType: 'building',
    entityId: buildingId,
    metadata: { updatedFields: Object.keys(updates) },
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  return toBuildingDto(updated);
}
