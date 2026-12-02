import { User } from '../models/User.js';
import { Complaint } from '../models/Complaint.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function toPublicUser(doc) {
  if (!doc) return null;
  return {
    id: String(doc._id || doc.id),
    fullName: doc.fullName,
    email: doc.email,
    role: doc.role,
    department: doc.department ?? null,
    hostel: doc.hostel ?? null,
    phone: doc.phone ?? null,
    studentId: doc.studentId ?? null,
    staffSpecialization: doc.staffSpecialization ?? null,
    isActive: doc.isActive,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function findUserByEmail(email) {
  const doc = await User.findOne({ email: email.toLowerCase().trim() }).lean();
  if (!doc) return null;
  return {
    ...toPublicUser(doc),
    passwordHash: doc.passwordHash,
  };
}

export async function findUserById(id) {
  const doc = await User.findById(id).select('-passwordHash').lean();
  return toPublicUser(doc);
}

export async function createUser({
  fullName,
  email,
  passwordHash,
  role = 'student',
  department = null,
  hostel = null,
  phone = null,
  studentId = null,
}) {
  const created = await User.create({
    fullName,
    email: email.toLowerCase().trim(),
    passwordHash,
    role,
    department,
    hostel,
    phone,
    studentId: studentId || null,
  });
  return toPublicUser(created.toObject());
}

export async function updateUserProfile(userId, fields) {
  const updates = {};
  const allowedKeys = ['fullName', 'department', 'hostel', 'phone', 'studentId'];

  for (const key of allowedKeys) {
    if (Object.prototype.hasOwnProperty.call(fields, key)) {
      updates[key] = fields[key] ?? null;
    }
  }

  if (Object.keys(updates).length === 0) {
    return findUserById(userId);
  }

  const updated = await User.findByIdAndUpdate(
    userId,
    { $set: updates },
    { new: true, runValidators: true }
  )
    .select('-passwordHash')
    .lean();

  return toPublicUser(updated);
}

export async function listUsers({ page = 1, limit = 20, role, search, isActive }) {
  const filter = {};

  if (role) {
    filter.role = role;
  }

  if (typeof isActive === 'boolean') {
    filter.isActive = isActive;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ fullName: regex }, { email: regex }, { studentId: regex }];
  }

  const skip = (page - 1) * limit;

  const [total, docs] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter)
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
  ]);

  return {
    items: docs.map(toPublicUser),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function updateUserRoleAndStatus(
  userId,
  { role, isActive, staffSpecialization }
) {
  const updates = { role };

  if (typeof isActive === 'boolean') {
    updates.isActive = isActive;
  }

  if (staffSpecialization !== undefined) {
    updates.staffSpecialization = staffSpecialization;
  }

  const updated = await User.findByIdAndUpdate(
    userId,
    { $set: updates },
    { new: true, runValidators: true }
  )
    .select('-passwordHash')
    .lean();

  return toPublicUser(updated);
}

export async function listStaffWithWorkload() {
  const [staffDocs, workloadCounts] = await Promise.all([
    User.find({ role: 'staff' }).select('-passwordHash').lean(),
    Complaint.aggregate([
      { $match: { assignedTo: { $ne: null } } },
      {
        $group: {
          _id: '$assignedTo',
          activeTasks: {
            $sum: {
              $cond: [{ $in: ['$status', ['Assigned', 'In Progress', 'Reopened']] }, 1, 0],
            },
          },
          completedTasks: {
            $sum: {
              $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0],
            },
          },
        },
      },
    ]),
  ]);

  const countsMap = new Map(
    workloadCounts.map((row) => [
      String(row._id),
      { activeTasks: row.activeTasks, completedTasks: row.completedTasks },
    ])
  );

  return staffDocs
    .map((doc) => {
      const counts = countsMap.get(String(doc._id)) || {
        activeTasks: 0,
        completedTasks: 0,
      };
      return {
        id: String(doc._id),
        fullName: doc.fullName,
        email: doc.email,
        department: doc.department ?? null,
        phone: doc.phone ?? null,
        staffSpecialization: doc.staffSpecialization ?? null,
        isActive: doc.isActive,
        activeTasks: counts.activeTasks,
        completedTasks: counts.completedTasks,
      };
    })
    .sort((a, b) => {
      if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
      if (a.activeTasks !== b.activeTasks) return a.activeTasks - b.activeTasks;
      return a.fullName.localeCompare(b.fullName);
    });
}
