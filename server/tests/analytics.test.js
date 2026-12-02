import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';

const IDS = {
  student1: '65f0000000000000000000a1',
  staff1: '65f0000000000000000000c3',
  admin1: '65f0000000000000000000d4',
};

const users = [
  { id: IDS.student1, fullName: 'Student', email: 's@campusfix.edu', role: 'student', isActive: true },
  { id: IDS.staff1, fullName: 'Staff', email: 'st@campusfix.edu', role: 'staff', isActive: true },
  { id: IDS.admin1, fullName: 'Admin', email: 'a@campusfix.edu', role: 'admin', isActive: true },
];

vi.mock('../src/config/database.js', () => ({
  connectDatabase: vi.fn().mockResolvedValue(true),
  disconnectDatabase: vi.fn().mockResolvedValue(true),
  testConnection: vi.fn().mockResolvedValue(true),
}));

vi.mock('../src/repositories/userRepository.js', () => ({
  toPublicUser: (u) => u,
  findUserById: vi.fn(async (id) => users.find((u) => u.id === id) || null),
}));

vi.mock('../src/repositories/analyticsRepository.js', () => ({
  getOverviewAnalytics: vi.fn(async (days) => ({
    periodDays: days,
    summary: {
      total: 12,
      openCount: 4,
      resolvedCount: 8,
      overdueCount: 1,
      resolutionRate: 66.7,
      avgResolutionHours: 14.5,
      recentPeriodTotal: 10,
    },
    statusBreakdown: [{ status: 'Resolved', count: 8 }],
    priorityBreakdown: [{ priority: 'High', count: 5 }],
    topBuildings: [],
    staffPerformance: [],
  })),
  getCategoryAnalytics: vi.fn(async () => [
    { category: 'Electrical', total: 7, openCount: 2, resolvedCount: 5, overdueCount: 1 },
  ]),
  getResolutionTimeAnalytics: vi.fn(async () => ({
    byPriority: [{ priority: 'High', resolvedCount: 5, avgHours: 10.2, minHours: 2.0, maxHours: 22.0 }],
    dailyTrend: [],
  })),
}));

vi.mock('../src/repositories/auditLogRepository.js', () => ({
  createAuditLog: vi.fn(async (entry) => entry),
  listAuditLogs: vi.fn(async () => ({
    items: [
      {
        id: '65f600000000000000000001',
        actorId: IDS.admin1,
        actorName: 'Admin',
        actorRole: 'admin',
        action: 'COMPLAINT_ASSIGNED',
        entityType: 'complaint',
        entityId: '65f200000000000000000001',
        metadata: {},
        createdAt: new Date().toISOString(),
      },
    ],
    total: 1,
    page: 1,
    limit: 25,
    totalPages: 1,
  })),
}));

import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { enqueueNotificationJob } from '../src/jobs/queues.js';

const app = createApp();

function tokenFor(user) {
  return jwt.sign({ sub: user.id, role: user.role, email: user.email }, env.jwtAccessSecret, {
    expiresIn: '15m',
  });
}

describe('Analytics, Audit Logs & Background Jobs (MongoDB/Mongoose)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('blocks non-admin users from analytics and audit-logs endpoints', async () => {
    const studentToken = tokenFor(users[0]);
    const staffToken = tokenFor(users[1]);

    const res1 = await request(app)
      .get('/api/analytics/overview')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res1.status).toBe(403);

    const res2 = await request(app)
      .get('/api/analytics/categories')
      .set('Authorization', `Bearer ${staffToken}`);
    expect(res2.status).toBe(403);

    const res3 = await request(app)
      .get('/api/audit-logs')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res3.status).toBe(403);
  });

  it('returns analytics overview, category stats, resolution-time, and audit logs for admins', async () => {
    const adminToken = tokenFor(users[2]);

    const overviewRes = await request(app)
      .get('/api/analytics/overview?days=30')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.data.summary.resolutionRate).toBe(66.7);

    const catRes = await request(app)
      .get('/api/analytics/categories')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(catRes.status).toBe(200);
    expect(catRes.body.data[0].category).toBe('Electrical');

    const resTimeRes = await request(app)
      .get('/api/analytics/resolution-time?days=30')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(resTimeRes.status).toBe(200);
    expect(resTimeRes.body.data.byPriority[0].priority).toBe('High');

    const auditRes = await request(app)
      .get('/api/audit-logs?page=1&limit=25')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.data).toHaveLength(1);
    expect(auditRes.body.data[0].action).toBe('COMPLAINT_ASSIGNED');
  });

  it('degrades gracefully when enqueueing background jobs in test/disabled Redis mode', async () => {
    const enqueued = await enqueueNotificationJob({
      notificationId: '65f500000000000000000001',
      userId: IDS.student1,
      type: 'STATUS_CHANGED',
    });
    expect(enqueued).toBe(false);
  });
});
