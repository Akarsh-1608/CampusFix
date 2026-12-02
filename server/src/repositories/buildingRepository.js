import { Building } from '../models/Building.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function toBuildingDto(doc) {
  if (!doc) return null;
  return {
    id: String(doc._id || doc.id),
    name: doc.name,
    code: doc.code,
    type: doc.type,
    floors: doc.floors,
    locationDescription: doc.locationDescription ?? null,
    isActive: doc.isActive,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function listBuildings({ type, search, includeInactive = false } = {}) {
  const filter = {};

  if (!includeInactive) {
    filter.isActive = true;
  }

  if (type) {
    filter.type = type;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { code: regex }];
  }

  const docs = await Building.find(filter).sort({ name: 1 }).lean();
  return docs.map(toBuildingDto);
}

export async function findBuildingById(id) {
  const doc = await Building.findById(id).lean();
  return toBuildingDto(doc);
}

export async function findBuildingByCode(code) {
  const doc = await Building.findOne({ code: code.toUpperCase().trim() }).lean();
  return toBuildingDto(doc);
}

export async function createBuilding({ name, code, type, floors, locationDescription }) {
  const created = await Building.create({
    name,
    code: code.toUpperCase().trim(),
    type,
    floors,
    locationDescription: locationDescription || null,
  });
  return toBuildingDto(created.toObject());
}

export async function updateBuilding(id, fields) {
  const updates = {};
  const allowedKeys = ['name', 'code', 'type', 'floors', 'locationDescription', 'isActive'];

  for (const key of allowedKeys) {
    if (Object.prototype.hasOwnProperty.call(fields, key)) {
      updates[key] = fields[key] ?? null;
    }
  }

  if (updates.code) {
    updates.code = updates.code.toUpperCase().trim();
  }

  if (Object.keys(updates).length === 0) {
    return findBuildingById(id);
  }

  const updated = await Building.findByIdAndUpdate(
    id,
    { $set: updates },
    { new: true, runValidators: true }
  ).lean();

  return toBuildingDto(updated);
}
