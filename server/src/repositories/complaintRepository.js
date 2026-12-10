import mongoose from 'mongoose';
import { Complaint } from '../models/Complaint.js';
import { Building } from '../models/Building.js';
import { Counter } from '../models/Counter.js';
import { ROLES } from '../utils/constants.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function toComplaintDto(doc) {
  if (!doc) return null;

  const building = doc.buildingId && typeof doc.buildingId === 'object' ? doc.buildingId : null;
  const creator = doc.createdBy && typeof doc.createdBy === 'object' ? doc.createdBy : null;
  const assignee = doc.assignedTo && typeof doc.assignedTo === 'object' ? doc.assignedTo : null;

  const activeAssign = (doc.assignments || []).find((a) => a.isActive);
  const now = Date.now();
  const isOverdue =
    Boolean(doc.dueAt) &&
    new Date(doc.dueAt).getTime() < now &&
    doc.status !== 'Resolved' &&
    doc.status !== 'Closed';

  return {
    id: String(doc._id || doc.id),
    ticketNumber: doc.ticketNumber,
    title: doc.title,
    description: doc.description,
    category: doc.category,
    priority: doc.priority,
    status: doc.status,
    buildingId: building ? String(building._id) : doc.buildingId ? String(doc.buildingId) : null,
    buildingName: building?.name || doc.buildingName || null,
    buildingCode: building?.code || doc.buildingCode || null,
    buildingType: building?.type || doc.buildingType || null,
    hostelOrDepartment: doc.hostelOrDepartment ?? null,
    floor: doc.floor ?? null,
    roomNumber: doc.roomNumber ?? null,
    createdBy: creator ? String(creator._id) : String(doc.createdBy),
    creatorName: creator?.fullName || doc.creatorName || null,
    creatorEmail: creator?.email || doc.creatorEmail || null,
    creatorStudentId: creator?.studentId || doc.creatorStudentId || null,
    assignedTo: assignee
      ? String(assignee._id)
      : doc.assignedTo
        ? String(doc.assignedTo)
        : null,
    assigneeName: assignee?.fullName || doc.assigneeName || null,
    assigneeEmail: assignee?.email || doc.assigneeEmail || null,
    assigneeSpecialization: assignee?.staffSpecialization || doc.assigneeSpecialization || null,
    activeAssignmentStatus: activeAssign?.status || null,
    resolutionNotes: doc.resolutionNotes ?? null,
    dueAt: doc.dueAt ?? null,
    isOverdue,
    resolvedAt: doc.resolvedAt ?? null,
    closedAt: doc.closedAt ?? null,
    reopenedCount: doc.reopenedCount || 0,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function generateTicketNumber() {
  const year = new Date().getUTCFullYear();
  const counterId = `complaint_ticket_${year}`;
  const counter = await Counter.findByIdAndUpdate(
    counterId,
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  ).lean();

  return `CMP-${year}-${String(counter.seq).padStart(5, '0')}`;
}

export async function createComplaint({
  ticketNumber,
  title,
  description,
  category,
  priority,
  buildingId = null,
  buildingName = null,
  hostelOrDepartment,
  floor,
  roomNumber,
  createdBy,
  dueAt,
}) {
  const created = await Complaint.create({
    ticketNumber,
    title,
    description,
    category,
    priority,
    status: 'Submitted',
    buildingId: buildingId || null,
    buildingName: buildingName || null,
    hostelOrDepartment: hostelOrDepartment || null,
    floor: floor || null,
    roomNumber: roomNumber || null,
    createdBy,
    dueAt: dueAt ? new Date(dueAt) : null,
  });

  return findComplaintById(created._id);
}

export async function findComplaintById(id) {
  const doc = await Complaint.findById(id)
    .populate('buildingId', 'name code type')
    .populate('createdBy', 'fullName email studentId')
    .populate('assignedTo', 'fullName email staffSpecialization')
    .lean();

  return toComplaintDto(doc);
}

export async function listComplaints(filters, user) {
  const match = {};

  if (user.role === ROLES.STUDENT) {
    match.createdBy = new mongoose.Types.ObjectId(user.id);
  } else if (user.role === ROLES.STAFF) {
    match.assignedTo = new mongoose.Types.ObjectId(user.id);
  }

  if (filters.status) {
    match.status = filters.status;
  }

  if (filters.category) {
    match.category = filters.category;
  }

  if (filters.priority) {
    match.priority = filters.priority;
  }

  if (filters.buildingId) {
    match.buildingId = new mongoose.Types.ObjectId(filters.buildingId);
  }

  if (filters.assignedTo && user.role === ROLES.ADMIN) {
    match.assignedTo = new mongoose.Types.ObjectId(filters.assignedTo);
  }

  if (filters.overdue === true) {
    match.dueAt = { $ne: null, $lt: new Date() };
    match.status = { $nin: ['Resolved', 'Closed'] };
  }

  if (filters.search) {
    const regex = new RegExp(escapeRegex(filters.search), 'i');
    const matchingBuildings = await Building.find({ name: regex }).select('_id').lean();
    const buildingIds = matchingBuildings.map((b) => b._id);

    match.$or = [
      { ticketNumber: regex },
      { title: regex },
      { description: regex },
      { roomNumber: regex },
      { buildingName: regex },
      ...(buildingIds.length > 0 ? [{ buildingId: { $in: buildingIds } }] : []),
    ];
  }

  const page = filters.page || 1;
  const limit = filters.limit || 15;
  const skip = (page - 1) * limit;
  const sortDir = filters.sortOrder === 'asc' ? 1 : -1;

  const total = await Complaint.countDocuments(match);

  let docs = [];
  if (filters.sortBy === 'priority') {
    const agg = await Complaint.aggregate([
      { $match: match },
      {
        $addFields: {
          priorityRank: {
            $switch: {
              branches: [
                { case: { $eq: ['$priority', 'Urgent'] }, then: 4 },
                { case: { $eq: ['$priority', 'High'] }, then: 3 },
                { case: { $eq: ['$priority', 'Medium'] }, then: 2 },
              ],
              default: 1,
            },
          },
        },
      },
      { $sort: { priorityRank: sortDir, createdAt: -1 } },
      { $skip: skip },
      { $limit: limit },
    ]);

    const ids = agg.map((d) => d._id);
    const populated = await Complaint.find({ _id: { $in: ids } })
      .populate('buildingId', 'name code type')
      .populate('createdBy', 'fullName email studentId')
      .populate('assignedTo', 'fullName email staffSpecialization')
      .lean();

    const byId = new Map(populated.map((d) => [String(d._id), d]));
    docs = ids.map((id) => byId.get(String(id))).filter(Boolean);
  } else {
    const sortFieldMap = {
      created_at: { createdAt: sortDir },
      updated_at: { updatedAt: sortDir },
      due_at: { dueAt: sortDir, createdAt: -1 },
    };
    const sortSpec = sortFieldMap[filters.sortBy] || { createdAt: -1 };

    docs = await Complaint.find(match)
      .populate('buildingId', 'name code type')
      .populate('createdBy', 'fullName email studentId')
      .populate('assignedTo', 'fullName email staffSpecialization')
      .sort(sortSpec)
      .skip(skip)
      .limit(limit)
      .lean();
  }

  return {
    items: docs.map(toComplaintDto),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function updateComplaintColumns(id, columnValues) {
  const updates = {};
  const allowedKeys = [
    'title',
    'description',
    'category',
    'buildingId',
    'buildingName',
    'hostelOrDepartment',
    'floor',
    'roomNumber',
    'priority',
    'status',
    'assignedTo',
    'resolutionNotes',
    'dueAt',
    'resolvedAt',
    'closedAt',
    'reopenedCount',
  ];

  for (const key of allowedKeys) {
    if (Object.prototype.hasOwnProperty.call(columnValues, key)) {
      updates[key] = columnValues[key];
    }
  }

  if (Object.keys(updates).length === 0) {
    return findComplaintById(id);
  }

  await Complaint.findByIdAndUpdate(id, { $set: updates }, { runValidators: true });
  return findComplaintById(id);
}

export async function createStatusHistoryEntry({
  complaintId,
  fromStatus,
  toStatus,
  changedBy,
  note = null,
}) {
  const updated = await Complaint.findByIdAndUpdate(
    complaintId,
    {
      $push: {
        statusHistory: {
          fromStatus,
          toStatus,
          changedBy,
          note,
          createdAt: new Date(),
        },
      },
    },
    { new: true }
  ).lean();

  const entry = updated?.statusHistory?.[updated.statusHistory.length - 1];
  return entry
    ? {
        id: String(entry._id),
        complaintId: String(complaintId),
        fromStatus: entry.fromStatus,
        toStatus: entry.toStatus,
        changedBy: String(entry.changedBy),
        note: entry.note,
        createdAt: entry.createdAt,
      }
    : null;
}

export async function getStatusHistoryByComplaintId(complaintId) {
  const doc = await Complaint.findById(complaintId)
    .select('statusHistory')
    .populate('statusHistory.changedBy', 'fullName role')
    .lean();

  if (!doc || !doc.statusHistory) return [];

  return [...doc.statusHistory]
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .map((entry) => {
      const actor =
        entry.changedBy && typeof entry.changedBy === 'object' ? entry.changedBy : null;
      return {
        id: String(entry._id),
        fromStatus: entry.fromStatus,
        toStatus: entry.toStatus,
        note: entry.note ?? null,
        createdAt: entry.createdAt,
        actor: {
          id: actor ? String(actor._id) : String(entry.changedBy),
          fullName: actor?.fullName || 'Unknown',
          role: actor?.role || 'user',
        },
      };
    });
}

export async function deactivatePreviousAssignments(complaintId, newStatus = 'reassigned') {
  await Complaint.updateOne(
    { _id: complaintId },
    {
      $set: {
        'assignments.$[active].isActive': false,
        'assignments.$[active].status': newStatus,
      },
    },
    {
      arrayFilters: [
        {
          'active.isActive': true,
          'active.status': { $in: ['pending', 'accepted'] },
        },
      ],
    }
  );
}

export async function createAssignment({ complaintId, staffId, assignedBy, notes = null }) {
  const updated = await Complaint.findByIdAndUpdate(
    complaintId,
    {
      $push: {
        assignments: {
          staffId,
          assignedBy,
          status: 'pending',
          notes,
          isActive: true,
          assignedAt: new Date(),
        },
      },
    },
    { new: true }
  ).lean();

  const created = updated?.assignments?.[updated.assignments.length - 1];
  return created
    ? {
        id: String(created._id),
        complaintId: String(complaintId),
        staffId: String(created.staffId),
        assignedBy: String(created.assignedBy),
        status: created.status,
        notes: created.notes,
        isActive: created.isActive,
        assignedAt: created.assignedAt,
      }
    : null;
}

export async function findActiveAssignmentForStaff(complaintId, staffId) {
  const doc = await Complaint.findById(complaintId).select('assignments').lean();
  if (!doc || !doc.assignments) return null;

  const found = doc.assignments.find(
    (a) => a.isActive && String(a.staffId) === String(staffId)
  );
  if (!found) return null;

  return {
    id: String(found._id),
    complaintId: String(complaintId),
    staffId: String(found.staffId),
    status: found.status,
    assignedAt: found.assignedAt,
  };
}

export async function updateAssignmentStatus(
  assignmentId,
  { status, rejectionReason = null, isActive = true }
) {
  const setFields = {
    'assignments.$.status': status,
    'assignments.$.isActive': isActive,
    'assignments.$.respondedAt': new Date(),
  };

  if (rejectionReason !== null) {
    setFields['assignments.$.rejectionReason'] = rejectionReason;
  }

  await Complaint.updateOne(
    { 'assignments._id': assignmentId },
    { $set: setFields }
  );
}

export async function listAssignmentsByComplaintId(complaintId) {
  const doc = await Complaint.findById(complaintId)
    .select('assignments')
    .populate('assignments.staffId', 'fullName staffSpecialization')
    .populate('assignments.assignedBy', 'fullName')
    .lean();

  if (!doc || !doc.assignments) return [];

  return [...doc.assignments]
    .sort((a, b) => new Date(b.assignedAt) - new Date(a.assignedAt))
    .map((row) => {
      const staff = row.staffId && typeof row.staffId === 'object' ? row.staffId : null;
      const admin = row.assignedBy && typeof row.assignedBy === 'object' ? row.assignedBy : null;
      return {
        id: String(row._id),
        status: row.status,
        notes: row.notes ?? null,
        rejectionReason: row.rejectionReason ?? null,
        isActive: row.isActive,
        assignedAt: row.assignedAt,
        respondedAt: row.respondedAt ?? null,
        staff: {
          id: staff ? String(staff._id) : String(row.staffId),
          fullName: staff?.fullName || 'Unknown',
          specialization: staff?.staffSpecialization ?? null,
        },
        assignedByName: admin?.fullName || 'Administrator',
      };
    });
}
