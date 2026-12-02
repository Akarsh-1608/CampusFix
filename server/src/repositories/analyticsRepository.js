import { Complaint } from '../models/Complaint.js';
import { Building } from '../models/Building.js';
import { User } from '../models/User.js';

export async function getOverviewAnalytics(days = 30) {
  const now = new Date();
  const since = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

  const [
    summaryRows,
    statusRows,
    priorityRows,
    buildings,
    buildingCounts,
    staffDocs,
    staffCounts,
  ] = await Promise.all([
    Complaint.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          openCount: {
            $sum: {
              $cond: [{ $not: [{ $in: ['$status', ['Resolved', 'Closed']] }] }, 1, 0],
            },
          },
          resolvedCount: {
            $sum: { $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0] },
          },
          overdueCount: {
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
          avgResolutionMs: {
            $avg: {
              $cond: [
                { $ne: ['$resolvedAt', null] },
                { $subtract: ['$resolvedAt', '$createdAt'] },
                null,
              ],
            },
          },
          recentPeriodTotal: {
            $sum: { $cond: [{ $gte: ['$createdAt', since] }, 1, 0] },
          },
        },
      },
    ]),
    Complaint.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]),
    Complaint.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } },
      { $project: { _id: 0, priority: '$_id', count: 1 } },
    ]),
    Building.find({ isActive: true }).lean(),
    Complaint.aggregate([
      {
        $group: {
          _id: '$buildingId',
          totalComplaints: { $sum: 1 },
          openComplaints: {
            $sum: {
              $cond: [{ $not: [{ $in: ['$status', ['Resolved', 'Closed']] }] }, 1, 0],
            },
          },
        },
      },
    ]),
    User.find({ role: 'staff', isActive: true }).select('-passwordHash').lean(),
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
          resolvedTasks: {
            $sum: { $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0] },
          },
          avgResolutionMs: {
            $avg: {
              $cond: [
                { $ne: ['$resolvedAt', null] },
                { $subtract: ['$resolvedAt', '$createdAt'] },
                null,
              ],
            },
          },
        },
      },
    ]),
  ]);

  const s = summaryRows[0] || {
    total: 0,
    openCount: 0,
    resolvedCount: 0,
    overdueCount: 0,
    avgResolutionMs: null,
    recentPeriodTotal: 0,
  };

  const resolutionRate =
    s.total > 0 ? Number(((s.resolvedCount / s.total) * 100).toFixed(1)) : 0;

  const avgResolutionHours =
    s.avgResolutionMs !== null && s.avgResolutionMs !== undefined
      ? Number((s.avgResolutionMs / (1000 * 60 * 60)).toFixed(2))
      : 0;

  const priorityOrder = { Urgent: 1, High: 2, Medium: 3, Low: 4 };
  const sortedPriorities = [...priorityRows].sort(
    (a, b) => (priorityOrder[a.priority] || 9) - (priorityOrder[b.priority] || 9)
  );

  const buildingMap = new Map(buildingCounts.map((b) => [String(b._id), b]));
  const topBuildings = buildings
    .map((b) => {
      const counts = buildingMap.get(String(b._id)) || {
        totalComplaints: 0,
        openComplaints: 0,
      };
      return {
        id: String(b._id),
        name: b.name,
        code: b.code,
        type: b.type,
        totalComplaints: counts.totalComplaints,
        openComplaints: counts.openComplaints,
      };
    })
    .sort((a, b) => {
      if (b.totalComplaints !== a.totalComplaints) return b.totalComplaints - a.totalComplaints;
      return a.name.localeCompare(b.name);
    })
    .slice(0, 10);

  const staffMap = new Map(staffCounts.map((st) => [String(st._id), st]));
  const staffPerformance = staffDocs
    .map((u) => {
      const st = staffMap.get(String(u._id)) || {
        activeTasks: 0,
        resolvedTasks: 0,
        avgResolutionMs: null,
      };
      return {
        id: String(u._id),
        fullName: u.fullName,
        specialization: u.staffSpecialization ?? null,
        activeTasks: st.activeTasks,
        resolvedTasks: st.resolvedTasks,
        avgResolutionHours:
          st.avgResolutionMs !== null && st.avgResolutionMs !== undefined
            ? Number((st.avgResolutionMs / (1000 * 60 * 60)).toFixed(2))
            : 0,
      };
    })
    .sort((a, b) => {
      if (b.resolvedTasks !== a.resolvedTasks) return b.resolvedTasks - a.resolvedTasks;
      return a.activeTasks - b.activeTasks;
    });

  return {
    periodDays: days,
    summary: {
      total: s.total,
      openCount: s.openCount,
      resolvedCount: s.resolvedCount,
      overdueCount: s.overdueCount,
      resolutionRate,
      avgResolutionHours,
      recentPeriodTotal: s.recentPeriodTotal,
    },
    statusBreakdown: statusRows,
    priorityBreakdown: sortedPriorities,
    topBuildings,
    staffPerformance,
  };
}

export async function getCategoryAnalytics() {
  const now = new Date();
  const rows = await Complaint.aggregate([
    {
      $group: {
        _id: '$category',
        total: { $sum: 1 },
        openCount: {
          $sum: {
            $cond: [{ $not: [{ $in: ['$status', ['Resolved', 'Closed']] }] }, 1, 0],
          },
        },
        resolvedCount: {
          $sum: { $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0] },
        },
        overdueCount: {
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
    { $sort: { total: -1 } },
    {
      $project: {
        _id: 0,
        category: '$_id',
        total: 1,
        openCount: 1,
        resolvedCount: 1,
        overdueCount: 1,
      },
    },
  ]);

  return rows;
}

export async function getResolutionTimeAnalytics(days = 30) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [byPriorityRaw, dailyTrend] = await Promise.all([
    Complaint.aggregate([
      { $match: { resolvedAt: { $ne: null } } },
      {
        $project: {
          priority: 1,
          durationMs: { $subtract: ['$resolvedAt', '$createdAt'] },
        },
      },
      {
        $group: {
          _id: '$priority',
          resolvedCount: { $sum: 1 },
          avgMs: { $avg: '$durationMs' },
          minMs: { $min: '$durationMs' },
          maxMs: { $max: '$durationMs' },
        },
      },
    ]),
    Complaint.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          submitted: { $sum: 1 },
          resolved: {
            $sum: { $cond: [{ $ne: ['$resolvedAt', null] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          day: '$_id',
          submitted: 1,
          resolved: 1,
        },
      },
    ]),
  ]);

  const toHours = (ms) =>
    ms !== null && ms !== undefined ? Number((ms / (1000 * 60 * 60)).toFixed(2)) : 0;

  const priorityOrder = { Urgent: 1, High: 2, Medium: 3, Low: 4 };
  const byPriority = byPriorityRaw
    .map((r) => ({
      priority: r._id,
      resolvedCount: r.resolvedCount,
      avgHours: toHours(r.avgMs),
      minHours: toHours(r.minMs),
      maxHours: toHours(r.maxMs),
    }))
    .sort((a, b) => (priorityOrder[a.priority] || 9) - (priorityOrder[b.priority] || 9));

  return {
    byPriority,
    dailyTrend,
  };
}
