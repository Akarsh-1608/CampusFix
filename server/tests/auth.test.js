import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

const mockState = {
  users: [],
  refreshTokens: [],
  auditLogs: [],
};

vi.mock('../src/config/database.js', () => ({
  connectDatabase: vi.fn().mockResolvedValue(true),
  disconnectDatabase: vi.fn().mockResolvedValue(true),
  testConnection: vi.fn().mockResolvedValue(true),
}));

vi.mock('../src/repositories/userRepository.js', () => ({
  toPublicUser: (row) => {
    if (!row) return null;
    return {
      id: row.id,
      fullName: row.fullName,
      email: row.email,
      role: row.role,
      department: row.department ?? null,
      hostel: row.hostel ?? null,
      phone: row.phone ?? null,
      studentId: row.studentId ?? null,
      staffSpecialization: row.staffSpecialization ?? null,
      isActive: row.isActive,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  },
  findUserByEmail: vi.fn(async (email) => mockState.users.find((u) => u.email === email) || null),
  findUserById: vi.fn(async (id) => mockState.users.find((u) => u.id === id) || null),
  createUser: vi.fn(async (data) => {
    const user = {
      id: `65f00000000000000000000${mockState.users.length + 1}`,
      fullName: data.fullName,
      email: data.email,
      passwordHash: data.passwordHash,
      role: data.role,
      department: data.department,
      hostel: data.hostel,
      phone: data.phone,
      studentId: data.studentId,
      staffSpecialization: null,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockState.users.push(user);
    return user;
  }),
  updateUserProfile: vi.fn(async (id, fields) => {
    const user = mockState.users.find((u) => u.id === id);
    if (!user) return null;
    if (fields.fullName !== undefined) user.fullName = fields.fullName;
    if (fields.department !== undefined) user.department = fields.department;
    return user;
  }),
  listUsers: vi.fn(async () => ({
    items: mockState.users,
    total: mockState.users.length,
    page: 1,
    limit: 20,
    totalPages: 1,
  })),
  updateUserRoleAndStatus: vi.fn(async (id, updates) => {
    const user = mockState.users.find((u) => u.id === id);
    if (!user) return null;
    user.role = updates.role;
    if (updates.isActive !== undefined) user.isActive = updates.isActive;
    return user;
  }),
}));

vi.mock('../src/repositories/refreshTokenRepository.js', () => ({
  createRefreshToken: vi.fn(async (entry) => {
    const record = {
      id: `65f10000000000000000000${mockState.refreshTokens.length + 1}`,
      userId: entry.userId,
      tokenHash: entry.tokenHash,
      expiresAt: entry.expiresAt,
      revokedAt: null,
      replacedByTokenHash: null,
    };
    mockState.refreshTokens.push(record);
    return record;
  }),
  findRefreshTokenByHash: vi.fn(
    async (hash) => mockState.refreshTokens.find((t) => t.tokenHash === hash) || null
  ),
  revokeRefreshToken: vi.fn(async (hash, replacedBy) => {
    const token = mockState.refreshTokens.find((t) => t.tokenHash === hash);
    if (token && !token.revokedAt) {
      token.revokedAt = new Date().toISOString();
      token.replacedByTokenHash = replacedBy;
    }
  }),
  revokeAllUserRefreshTokens: vi.fn(async (userId) => {
    mockState.refreshTokens.forEach((t) => {
      if (t.userId === userId && !t.revokedAt) {
        t.revokedAt = new Date().toISOString();
      }
    });
  }),
}));

vi.mock('../src/repositories/auditLogRepository.js', () => ({
  createAuditLog: vi.fn(async (entry) => {
    mockState.auditLogs.push(entry);
    return entry;
  }),
}));

vi.mock('../src/repositories/dashboardRepository.js', () => ({
  getStudentDashboardSummary: vi.fn(async () => ({
    stats: { total: 0, pending: 0, in_progress: 0, resolved: 0 },
    recentComplaints: [],
  })),
  getStaffDashboardSummary: vi.fn(async () => ({
    stats: { assigned: 0, active_tasks: 0, completed_tasks: 0, overdue_assignments: 0 },
    recentAssignments: [],
  })),
  getAdminDashboardSummary: vi.fn(async () => ({
    stats: {
      total: 0,
      pending: 0,
      overdue: 0,
      resolved: 0,
      total_students: 1,
      total_staff: 0,
      total_admins: 1,
      total_buildings: 5,
    },
    categories: [],
    recentReports: [],
  })),
}));

import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';

const app = createApp();

describe('Authentication & RBAC API (MongoDB/Mongoose)', () => {
  beforeEach(() => {
    mockState.users = [];
    mockState.refreshTokens = [];
    mockState.auditLogs = [];
  });

  it('registers a student account and ignores injected role field (mass assignment protection)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Aarav Patel',
      email: 'aarav@campusfix.edu',
      password: 'Password123',
      role: 'admin',
      department: 'Computer Science',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.role).toBe('student');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.accessToken).toBeTruthy();
    expect(mockState.auditLogs[0].action).toBe('USER_REGISTERED');
  });

  it('rejects weak passwords during registration', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Test User',
      email: 'weak@campusfix.edu',
      password: 'weak',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('logs in an existing active user and issues tokens', async () => {
    const passwordHash = await bcrypt.hash('CampusFix@123', 10);
    mockState.users.push({
      id: '65f000000000000000000099',
      fullName: 'Student One',
      email: 'student@campusfix.edu',
      passwordHash,
      role: 'student',
      isActive: true,
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'student@campusfix.edu',
      password: 'CampusFix@123',
    });

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.user.email).toBe('student@campusfix.edu');
  });

  it('rejects invalid login credentials with generic 401', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'missing@campusfix.edu',
      password: 'WrongPassword1',
    });

    expect(res.status).toBe(401);
    expect(res.body.code).toBe('INVALID_CREDENTIALS');
  });

  it('rotates refresh tokens and revokes all tokens on reuse detection', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      fullName: 'Refresh Tester',
      email: 'refresh@campusfix.edu',
      password: 'Password123',
    });

    const firstRefresh = regRes.body.data.refreshToken;
    const refreshRes = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: firstRefresh });

    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.refreshToken).not.toBe(firstRefresh);

    const reuseRes = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: firstRefresh });

    expect(reuseRes.status).toBe(401);
    expect(reuseRes.body.code).toBe('TOKEN_REUSE_DETECTED');
  });

  it('enforces RBAC on admin-only user endpoints', async () => {
    const studentId = '65f000000000000000000011';
    const adminId = '65f000000000000000000022';

    mockState.users.push(
      {
        id: studentId,
        fullName: 'Student User',
        email: 'stu@campusfix.edu',
        role: 'student',
        isActive: true,
      },
      {
        id: adminId,
        fullName: 'Admin User',
        email: 'adm@campusfix.edu',
        role: 'admin',
        isActive: true,
      }
    );

    const studentToken = jwt.sign(
      { sub: studentId, role: 'student', email: 'stu@campusfix.edu' },
      env.jwtAccessSecret,
      { expiresIn: '15m' }
    );
    const adminToken = jwt.sign(
      { sub: adminId, role: 'admin', email: 'adm@campusfix.edu' },
      env.jwtAccessSecret,
      { expiresIn: '15m' }
    );

    const unauthRes = await request(app).get('/api/users/me');
    expect(unauthRes.status).toBe(401);

    const forbiddenRes = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(forbiddenRes.status).toBe(403);

    const allowedRes = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(allowedRes.status).toBe(200);
  });
});
