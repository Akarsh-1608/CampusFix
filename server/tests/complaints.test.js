import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';

const IDS = {
  studentA: '65f0000000000000000000a1',
  studentB: '65f0000000000000000000b2',
  staff1: '65f0000000000000000000c3',
  admin1: '65f0000000000000000000d4',
  building1: '65f100000000000000000001',
};

const state = {
  users: [],
  buildings: [],
  complaints: [],
  assignments: [],
  history: [],
  auditLogs: [],
  seq: 0,
};

vi.mock('../src/config/database.js', () => ({
  connectDatabase: vi.fn().mockResolvedValue(true),
  disconnectDatabase: vi.fn().mockResolvedValue(true),
  testConnection: vi.fn().mockResolvedValue(true),
}));

vi.mock('../src/repositories/userRepository.js', () => ({
  toPublicUser: (u) => u,
  findUserById: vi.fn(async (id) => state.users.find((u) => u.id === id) || null),
  findUserByEmail: vi.fn(async (email) => state.users.find((u) => u.email === email) || null),
  listUsers: vi.fn(async () => ({ items: state.users, total: state.users.length, page: 1, limit: 20, totalPages: 1 })),
  listStaffWithWorkload: vi.fn(async () => []),
}));

vi.mock('../src/repositories/buildingRepository.js', () => ({
  toBuildingDto: (b) => b,
  listBuildings: vi.fn(async () => state.buildings.filter((b) => b.isActive)),
  findBuildingById: vi.fn(async (id) => state.buildings.find((b) => b.id === id) || null),
  findBuildingByCode: vi.fn(async (code) => state.buildings.find((b) => b.code === code) || null),
  createBuilding: vi.fn(async (input) => {
    const b = { id: '65f100000000000000000002', ...input, isActive: true };
    state.buildings.push(b);
    return b;
  }),
  updateBuilding: vi.fn(async (id, fields) => {
    const b = state.buildings.find((item) => item.id === id);
    if (!b) return null;
    Object.assign(b, fields);
    return b;
  }),
}));

vi.mock('../src/repositories/auditLogRepository.js', () => ({
  createAuditLog: vi.fn(async (entry) => {
    state.auditLogs.push(entry);
    return entry;
  }),
}));

vi.mock('../src/repositories/commentRepository.js', () => ({
  createComment: vi.fn(async () => ({})),
  listCommentsByComplaintId: vi.fn(async () => []),
}));

vi.mock('../src/repositories/attachmentRepository.js', () => ({
  createAttachment: vi.fn(async () => ({})),
  listAttachmentsByComplaintId: vi.fn(async () => []),
  findAttachmentById: vi.fn(async () => null),
}));

vi.mock('../src/repositories/notificationRepository.js', () => ({
  createNotification: vi.fn(async (entry) => ({ id: '65f900000000000000000001', ...entry })),
}));

vi.mock('../src/sockets/socketServer.js', () => ({
  initSocketServer: vi.fn(),
  emitToUser: vi.fn(),
  emitToAdmins: vi.fn(),
  emitComplaintRealtimeUpdate: vi.fn(),
}));

vi.mock('../src/repositories/complaintRepository.js', () => {
  const formatComplaint = (c) => {
    if (!c) return null;
    const activeAssign = state.assignments.find((a) => a.complaintId === c.id && a.isActive);
    return {
      ...c,
      activeAssignmentStatus: activeAssign?.status || null,
    };
  };

  return {
    generateTicketNumber: vi.fn(async () => {
      state.seq += 1;
      return `CMP-2026-${String(state.seq).padStart(5, '0')}`;
    }),
    createComplaint: vi.fn(async (data) => {
      const building = state.buildings.find((b) => b.id === data.buildingId);
      const creator = state.users.find((u) => u.id === data.createdBy);
      const complaint = {
        id: `65f2${String(state.complaints.length + 1).padStart(20, '0')}`,
        ticketNumber: data.ticketNumber,
        title: data.title,
        description: data.description,
        category: data.category,
        priority: data.priority,
        status: 'Submitted',
        buildingId: data.buildingId || null,
        buildingName: building?.name || data.buildingName || 'Building',
        buildingCode: building?.code || null,
        hostelOrDepartment: data.hostelOrDepartment || null,
        floor: data.floor || null,
        roomNumber: data.roomNumber || null,
        createdBy: data.createdBy,
        creatorName: creator?.fullName || 'Student',
        creatorEmail: creator?.email || '',
        assignedTo: null,
        assigneeName: null,
        resolutionNotes: null,
        dueAt: data.dueAt,
        isOverdue: false,
        resolvedAt: null,
        closedAt: null,
        reopenedCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      state.complaints.push(complaint);
      return formatComplaint(complaint);
    }),
    findComplaintById: vi.fn(async (id) => {
      const found = state.complaints.find((c) => c.id === id);
      return formatComplaint(found);
    }),
    listComplaints: vi.fn(async (_filters, user) => {
      const items = state.complaints.filter((c) => {
        if (user.role === 'student') return c.createdBy === user.id;
        if (user.role === 'staff') return c.assignedTo === user.id;
        return true;
      });
      return { items: items.map(formatComplaint), total: items.length, page: 1, limit: 15, totalPages: 1 };
    }),
    updateComplaintColumns: vi.fn(async (id, updates) => {
      const c = state.complaints.find((item) => item.id === id);
      if (!c) return null;
      Object.assign(c, updates);
      if (updates.assignedTo) {
        const staff = state.users.find((u) => u.id === updates.assignedTo);
        c.assigneeName = staff?.fullName || null;
      } else if (updates.assignedTo === null) {
        c.assigneeName = null;
      }
      return formatComplaint(c);
    }),
    createStatusHistoryEntry: vi.fn(async (entry) => {
      state.history.push({ id: `hist-${state.history.length + 1}`, ...entry });
      return entry;
    }),
    getStatusHistoryByComplaintId: vi.fn(async (complaintId) =>
      state.history.filter((h) => h.complaintId === complaintId)
    ),
    deactivatePreviousAssignments: vi.fn(async (complaintId, newStatus) => {
      state.assignments.forEach((a) => {
        if (a.complaintId === complaintId && a.isActive) {
          a.isActive = false;
          a.status = newStatus;
        }
      });
    }),
    createAssignment: vi.fn(async ({ complaintId, staffId, assignedBy, notes }) => {
      const a = {
        id: `assign-${state.assignments.length + 1}`,
        complaintId,
        staffId,
        assignedBy,
        notes,
        status: 'pending',
        isActive: true,
      };
      state.assignments.push(a);
      return a;
    }),
    findActiveAssignmentForStaff: vi.fn(async (complaintId, staffId) =>
      state.assignments.find(
        (a) => a.complaintId === complaintId && a.staffId === staffId && a.isActive
      ) || null
    ),
    updateAssignmentStatus: vi.fn(async (id, { status, rejectionReason, isActive }) => {
      const a = state.assignments.find((item) => item.id === id);
      if (a) {
        a.status = status;
        a.rejectionReason = rejectionReason;
        a.isActive = isActive;
      }
    }),
    listAssignmentsByComplaintId: vi.fn(async (complaintId) =>
      state.assignments.filter((a) => a.complaintId === complaintId)
    ),
  };
});

import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';

const app = createApp();

function tokenFor(user) {
  return jwt.sign({ sub: user.id, role: user.role, email: user.email }, env.jwtAccessSecret, {
    expiresIn: '15m',
  });
}

describe('Complaints, Ownership, Assignment & Status Transitions (MongoDB/Mongoose)', () => {
  beforeEach(() => {
    state.users = [
      { id: IDS.studentA, fullName: 'Student A', email: 'a@campusfix.edu', role: 'student', isActive: true },
      { id: IDS.studentB, fullName: 'Student B', email: 'b@campusfix.edu', role: 'student', isActive: true },
      { id: IDS.staff1, fullName: 'Staff One', email: 'staff@campusfix.edu', role: 'staff', isActive: true },
      { id: IDS.admin1, fullName: 'Admin One', email: 'admin@campusfix.edu', role: 'admin', isActive: true },
    ];
    state.buildings = [
      { id: IDS.building1, name: 'Aryabhatta Hostel', code: 'HOSTEL-A', type: 'hostel', floors: 5, isActive: true },
    ];
    state.complaints = [];
    state.assignments = [];
    state.history = [];
    state.auditLogs = [];
    state.seq = 0;
  });

  it('allows a student to create a complaint and enforces ownership on read', async () => {
    const tokenA = tokenFor(state.users[0]);
    const tokenB = tokenFor(state.users[1]);

    const createRes = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Broken switchboard in room 202',
        description: 'The main study desk switchboard is loose and sparks when plugged in.',
        category: 'Electrical',
        buildingId: IDS.building1,
        roomNumber: '202',
        priority: 'High',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.ticketNumber).toBe('CMP-2026-00001');
    expect(createRes.body.data.status).toBe('Submitted');
    const complaintId = createRes.body.data.id;

    const ownerView = await request(app)
      .get(`/api/complaints/${complaintId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(ownerView.status).toBe(200);

    const otherStudentView = await request(app)
      .get(`/api/complaints/${complaintId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(otherStudentView.status).toBe(403);
  });

  it('prevents invalid status transitions and enforces assignment + staff resolution flow', async () => {
    const studentToken = tokenFor(state.users[0]);
    const staffToken = tokenFor(state.users[2]);
    const adminToken = tokenFor(state.users[3]);

    const createRes = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Wi-Fi access point offline',
        description: 'Third floor corridor access point has no signal since morning.',
        category: 'Wi-Fi and networking',
        buildingId: IDS.building1,
        priority: 'Medium',
      });
    const complaintId = createRes.body.data.id;

    const invalidTransition = await request(app)
      .post(`/api/complaints/${complaintId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Resolved', resolutionNotes: 'Skipped workflow' });
    expect(invalidTransition.status).toBe(400);
    expect(invalidTransition.body.code).toBe('INVALID_STATUS_TRANSITION');

    const forbiddenAssign = await request(app)
      .post(`/api/complaints/${complaintId}/assign`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ staffId: IDS.staff1 });
    expect(forbiddenAssign.status).toBe(403);

    const assignRes = await request(app)
      .post(`/api/complaints/${complaintId}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ staffId: IDS.staff1, notes: 'Check PoE switch port 4' });
    expect(assignRes.status).toBe(200);
    expect(assignRes.body.data.status).toBe('Assigned');
    expect(assignRes.body.data.assignedTo).toBe(IDS.staff1);

    const acceptRes = await request(app)
      .post(`/api/complaints/${complaintId}/assignment-response`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ decision: 'accepted' });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.status).toBe('In Progress');

    const missingNotesRes = await request(app)
      .post(`/api/complaints/${complaintId}/status`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ status: 'Resolved' });
    expect(missingNotesRes.status).toBe(400);

    const resolveRes = await request(app)
      .post(`/api/complaints/${complaintId}/status`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        status: 'Resolved',
        resolutionNotes: 'Replaced faulty RJ45 patch cable and rebooted AP.',
      });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.data.status).toBe('Resolved');

    const reopenRes = await request(app)
      .post(`/api/complaints/${complaintId}/reopen`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ reason: 'Access point dropped offline again after 10 minutes.' });
    expect(reopenRes.status).toBe(200);
    expect(reopenRes.body.data.status).toBe('Reopened');
    expect(reopenRes.body.data.reopenedCount).toBe(1);
  });

  it('allows staff to reject an assignment with a reason and returns ticket to Acknowledged', async () => {
    const studentToken = tokenFor(state.users[0]);
    const staffToken = tokenFor(state.users[2]);
    const adminToken = tokenFor(state.users[3]);

    const createRes = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Water leakage in washroom',
        description: 'Pipe joint behind sink is leaking continuously.',
        category: 'Plumbing',
        buildingId: IDS.building1,
      });
    const complaintId = createRes.body.data.id;

    await request(app)
      .post(`/api/complaints/${complaintId}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ staffId: IDS.staff1 });

    const rejectRes = await request(app)
      .post(`/api/complaints/${complaintId}/assignment-response`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        decision: 'rejected',
        reason: 'Assigned to electrical team by mistake; requires plumbing crew.',
      });

    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.status).toBe('Acknowledged');
    expect(rejectRes.body.data.assignedTo).toBeNull();
  });

  it('enforces RBAC on building creation', async () => {
    const studentToken = tokenFor(state.users[0]);
    const adminToken = tokenFor(state.users[3]);

    const forbidden = await request(app)
      .post('/api/buildings')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ name: 'Test Block', code: 'TEST-1', type: 'academic', floors: 2 });
    expect(forbidden.status).toBe(403);

    const allowed = await request(app)
      .post('/api/buildings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Academic Block D', code: 'ACAD-D', type: 'academic', floors: 4 });
    expect(allowed.status).toBe(201);
    expect(allowed.body.data.code).toBe('ACAD-D');
  });

  it('accepts manually entered buildingName when creating a complaint', async () => {
    const studentToken = tokenFor(state.users[0]);

    const res = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Broken window latch in seminar hall',
        description: 'Window latch cannot close properly during rain.',
        category: 'Civil maintenance',
        buildingName: 'Centenary Lecture Complex',
        hostelOrDepartment: 'Mathematics Department',
        priority: 'Medium',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.buildingName).toBe('Centenary Lecture Complex');
  });
});
