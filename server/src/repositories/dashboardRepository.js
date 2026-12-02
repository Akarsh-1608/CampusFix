import mongoose from 'mongoose';
import { Complaint } from '../models/Complaint.js';
import { User } from '../models/User.js';
import { Building } from '../models/Building.js';

function mapRecentRow(doc, includeReporter = false) {
  const building = doc.buildingId && typeof doc.buildingId === 'object' ? doc.buildingId : null;
  const reporter = doc.createdBy && typeof doc.createdBy === 'object' ? doc.createdBy : null;
  return {
    id: String(doc._id),
    ticket_number: doc.ticketNumber,
    title: doc.title,
    category: doc.category,
    priority: doc.priority,
    status: doc.status,
    due_at: doc.dueAt ?? null,
    created_at: doc.createdAt,
    updated_at: doc.updatedAt,
    building_name: building?.name || '—',
    ...(includeReporter ? { reporter_name: reporter?.fullName || 'Student' } : {}),
  };
}

export async function getStudentDashboardSummary(userId) {
  const ownerId = new mongoose.Types.ObjectId(userId);

  const [aggRows, recentDocs] = await Promise.all([
    Complaint.aggregate([
      { $match: { createdBy: ownerId } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          pending: {
            $sum: {
              $cond: [
                { $in: ['$status', ['Submitted', 'Acknowledged', 'Assigned', 'Reopened']] },
                1,
                0,
              ],
            },
          },
          in_progress: {
            $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] },
          },
          resolved: {
            $sum: { $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0] },
          },
        },
      },
    ]),
    Complaint.find({ createdBy: ownerId })
      .populate('buildingId', 'name')
      .sort({ updatedAt: -1 })
      .limit(5)
      .lean(),
  ]);

  const stats = aggRows[0]
    ? {
        total: aggRows[0].total,
        pending: aggRows[0].pending,
        in_progress: aggRows[0].in_progress,
        resolved: aggRows[0].resolved,
      }
    : { total: 0, pending: 0, in_progress: 0, resolved: 0 };

  return {
    stats,
    recentComplaints: recentDocs.map((d) => mapRecentRow(d, false)),
  };
}

export async function getStaffDashboardSummary(staffId) {
  const assigneeId = new mongoose.Types.ObjectId(staffId);
  const now = new Date();

  const [aggRows, recentDocs] = await Promise.all([
    Complaint.aggregate([
      { $match: { assignedTo: assigneeId } },
      {
        $group: {
          _id: null,
          assigned: { $sum: 1 },
          active_tasks: {
            $sum: {
              $cond: [{ $in: ['$status', ['Assigned', 'In Progress', 'Reopened']] }, 1, 0],
            },
          },
          completed_tasks: {
            $sum: {
              $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0],
            },
          },
          overdue_assignments: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $ne: ['$dueAt', null] },
                    { $lt: ['$dueAt', now] },
                    { $not: [{ $in: ['$status', ['Resolved', 'Closed']] }] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    Complaint.find({ assignedTo: assigneeId })
      .populate('buildingId', 'name')
      .sort({ updatedAt: -1 })
      .limit(5)
      .lean(),
  ]);

  const stats = aggRows[0]
    ? {
        assigned: aggRows[0].assigned,
        active_tasks: aggRows[0].active_tasks,
        completed_tasks: aggRows[0].completed_tasks,
        overdue_assignments: aggRows[0].overdue_assignments,
      }
    : { assigned: 0, active_tasks: 0, completed_tasks: 0, overdue_assignments: 0 };

  return {
    stats,
    recentAssignments: recentDocs.map((d) => mapRecentRow(d, false)),
  };
}

export async function getAdminDashboardSummary() {
  const now = new Date();

  const [complaintAgg, userAgg, totalBuildings, categoryRows, recentDocs] = await Promise.all([
    Complaint.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          pending: {
            $sum: {
              $cond: [
                {
                  $in: [
                    '$status',
                    ['Submitted', 'Acknowledged', 'Assigned', 'In Progress', 'Reopened'],
                  ],
                },
                1,
                0,
              ],
            },
          },
          overdue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $ne: ['$dueAt', null] },
                    { $lt: ['$dueAt', now] },
                    { $not: [{ $in: ['$status', ['Resolved', 'Closed']] }] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          resolved: {
            $sum: { $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0] },
          },
        },
      },
    ]),
    User.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: null,
          total_students: { $sum: { $cond: [{ $eq: ['$role', 'student'] }, 1, 0] } },
          total_staff: { $sum: { $cond: [{ $eq: ['$role', 'staff'] }, 1, 0] } },
          total_admins: { $sum: { $cond: [{ $eq: ['$role', 'admin'] }, 1, 0] } },
        },
      },
    ]),
    Building.countDocuments({ isActive: true }),
    Complaint.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { _id: 0, category: '$_id', count: 1 } },
    ]),
    Complaint.find({})
      .populate('buildingId', 'name')
      .populate('createdBy', 'fullName')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  const cStats = complaintAgg[0] || { total: 0, pending: 0, overdue: 0, resolved: 0 };
  const uStats = userAgg[0] || { total_students: 0, total_staff: 0, total_admins: 0 };

  return {
    stats: {
      total: cStats.total,
      pending: cStats.pending,
      overdue: cStats.overdue,
      resolved: cStats.resolved,
      total_students: uStats.total_students,
      total_staff: uStats.total_staff,
      total_admins: uStats.total_admins,
      total_buildings: totalBuildings,
    },
    categories: categoryRows,
    recentReports: recentDocs.map((d) => mapRecentRow(d, true)),
  };
}
