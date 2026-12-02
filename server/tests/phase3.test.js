import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, it, expect, vi, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';

const IDS = {
  studentA: '65f0000000000000000000a1',
  studentB: '65f0000000000000000000b2',
  staff1: '65f0000000000000000000c3',
  admin1: '65f0000000000000000000d4',
  complaint1: '65f200000000000000000001',
};

const state = {
  users: [],
  complaints: [],
  comments: [],
  attachments: [],
  notifications: [],
  auditLogs: [],
  createdDiskFiles: [],
};

vi.mock('../src/config/database.js', () => ({
  connectDatabase: vi.fn().mockResolvedValue(true),
  disconnectDatabase: vi.fn().mockResolvedValue(true),
  testConnection: vi.fn().mockResolvedValue(true),
}));

vi.mock('../src/repositories/userRepository.js', () => ({
  toPublicUser: (u) => u,
  findUserById: vi.fn(async (id) => state.users.find((u) => u.id === id) || null),
  findUserByEmail: vi.fn(async () => null),
}));

vi.mock('../src/repositories/buildingRepository.js', () => ({
  findBuildingById: vi.fn(async () => ({ id: '65f100000000000000000001', isActive: true })),
}));

vi.mock('../src/repositories/auditLogRepository.js', () => ({
  createAuditLog: vi.fn(async (entry) => {
    state.auditLogs.push(entry);
    return entry;
  }),
}));

vi.mock('../src/repositories/complaintRepository.js', () => ({
  findComplaintById: vi.fn(async (id) => state.complaints.find((c) => c.id === id) || null),
  getStatusHistoryByComplaintId: vi.fn(async () => []),
  listAssignmentsByComplaintId: vi.fn(async () => []),
}));

vi.mock('../src/repositories/commentRepository.js', () => ({
  createComment: vi.fn(async ({ complaintId, userId, body, isInternal }) => {
    const author = state.users.find((u) => u.id === userId);
    const comment = {
      id: `65f3${String(state.comments.length + 1).padStart(20, '0')}`,
      complaintId,
      userId,
      authorName: author?.fullName || 'User',
      authorRole: author?.role || 'student',
      body,
      isInternal,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    state.comments.push(comment);
    return comment;
  }),
  listCommentsByComplaintId: vi.fn(async (complaintId, includeInternal) =>
    state.comments.filter(
      (c) => c.complaintId === complaintId && (includeInternal || !c.isInternal)
    )
  ),
}));

vi.mock('../src/repositories/attachmentRepository.js', () => ({
  createAttachment: vi.fn(async (data) => {
    const row = {
      id: `65f4${String(state.attachments.length + 1).padStart(20, '0')}`,
      complaintId: data.complaintId,
      uploadedBy: data.uploadedBy,
      attachmentType: data.attachmentType,
      fileName: data.fileName,
      filePath: data.filePath,
      mimeType: data.mimeType,
      fileSize: data.fileSize,
      createdAt: new Date().toISOString(),
    };
    state.attachments.push(row);
    state.createdDiskFiles.push(data.filePath);
    return {
      id: row.id,
      complaintId: row.complaintId,
      uploadedBy: row.uploadedBy,
      attachmentType: row.attachmentType,
      fileName: row.fileName,
      mimeType: row.mimeType,
      fileSize: row.fileSize,
      createdAt: row.createdAt,
    };
  }),
  listAttachmentsByComplaintId: vi.fn(async (complaintId) =>
    state.attachments
      .filter((a) => a.complaintId === complaintId)
      .map((row) => ({
        id: row.id,
        complaintId: row.complaintId,
        uploadedBy: row.uploadedBy,
        attachmentType: row.attachmentType,
        fileName: row.fileName,
        mimeType: row.mimeType,
        fileSize: row.fileSize,
        createdAt: row.createdAt,
      }))
  ),
  findAttachmentById: vi.fn(
    async (attachmentId, complaintId) =>
      state.attachments.find(
        (a) => a.id === attachmentId && a.complaintId === complaintId
      ) || null
  ),
}));

vi.mock('../src/repositories/notificationRepository.js', () => ({
  createNotification: vi.fn(async ({ userId, complaintId, type, title, message }) => {
    const n = {
      id: `65f5${String(state.notifications.length + 1).padStart(20, '0')}`,
      userId,
      complaintId,
      type,
      title,
      message,
      isRead: false,
      readAt: null,
      createdAt: new Date().toISOString(),
    };
    state.notifications.push(n);
    return n;
  }),
  listNotificationsByUser: vi.fn(async (userId, { unreadOnly }) => {
    const userItems = state.notifications.filter((n) => n.userId === userId);
    const items = unreadOnly ? userItems.filter((n) => !n.isRead) : userItems;
    return {
      items,
      unreadCount: userItems.filter((n) => !n.isRead).length,
      total: items.length,
      page: 1,
      limit: 20,
      totalPages: 1,
    };
  }),
  markNotificationAsRead: vi.fn(async (notificationId, userId) => {
    const n = state.notifications.find((item) => item.id === notificationId && item.userId === userId);
    if (!n) return null;
    n.isRead = true;
    n.readAt = new Date().toISOString();
    return n;
  }),
  markAllNotificationsAsRead: vi.fn(async (userId) => {
    let count = 0;
    state.notifications.forEach((n) => {
      if (n.userId === userId && !n.isRead) {
        n.isRead = true;
        n.readAt = new Date().toISOString();
        count += 1;
      }
    });
    return count;
  }),
}));

vi.mock('../src/sockets/socketServer.js', () => ({
  initSocketServer: vi.fn(),
  emitToUser: vi.fn(),
  emitToAdmins: vi.fn(),
  emitComplaintRealtimeUpdate: vi.fn(),
}));

import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { UPLOADS_DIR } from '../src/middleware/upload.js';

const app = createApp();

function tokenFor(user) {
  return jwt.sign({ sub: user.id, role: user.role, email: user.email }, env.jwtAccessSecret, {
    expiresIn: '15m',
  });
}

describe('Comments, File Uploads, and Notifications (MongoDB/Mongoose)', () => {
  beforeEach(() => {
    state.users = [
      { id: IDS.studentA, fullName: 'Student A', email: 'a@campusfix.edu', role: 'student', isActive: true },
      { id: IDS.studentB, fullName: 'Student B', email: 'b@campusfix.edu', role: 'student', isActive: true },
      { id: IDS.staff1, fullName: 'Staff One', email: 'staff@campusfix.edu', role: 'staff', isActive: true },
      { id: IDS.admin1, fullName: 'Admin One', email: 'admin@campusfix.edu', role: 'admin', isActive: true },
    ];
    state.complaints = [
      {
        id: IDS.complaint1,
        ticketNumber: 'CMP-2026-00001',
        title: 'Flickering tube light',
        status: 'In Progress',
        createdBy: IDS.studentA,
        assignedTo: IDS.staff1,
      },
    ];
    state.comments = [];
    state.attachments = [];
    state.notifications = [];
    state.auditLogs = [];
  });

  afterAll(async () => {
    await Promise.all(
      state.createdDiskFiles.map((file) =>
        fs.unlink(path.join(UPLOADS_DIR, file)).catch(() => {})
      )
    );
  });

  it('prevents students from posting or reading internal work notes', async () => {
    const studentToken = tokenFor(state.users[0]);
    const staffToken = tokenFor(state.users[2]);

    const forbiddenInternal = await request(app)
      .post(`/api/complaints/${IDS.complaint1}/comments`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ body: 'Trying internal note', isInternal: true });
    expect(forbiddenInternal.status).toBe(403);

    await request(app)
      .post(`/api/complaints/${IDS.complaint1}/comments`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ body: 'Internal ballast check', isInternal: true });

    await request(app)
      .post(`/api/complaints/${IDS.complaint1}/comments`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ body: 'Technician is on the way', isInternal: false });

    const studentView = await request(app)
      .get(`/api/complaints/${IDS.complaint1}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(studentView.status).toBe(200);
    expect(studentView.body.data.comments).toHaveLength(1);
    expect(studentView.body.data.comments[0].body).toBe('Technician is on the way');

    const staffView = await request(app)
      .get(`/api/complaints/${IDS.complaint1}`)
      .set('Authorization', `Bearer ${staffToken}`);
    expect(staffView.status).toBe(200);
    expect(staffView.body.data.comments).toHaveLength(2);
  });

  it('validates uploaded file types and enforces attachment ownership', async () => {
    const studentAToken = tokenFor(state.users[0]);
    const studentBToken = tokenFor(state.users[1]);

    const invalidTypeRes = await request(app)
      .post(`/api/complaints/${IDS.complaint1}/attachments`)
      .set('Authorization', `Bearer ${studentAToken}`)
      .attach('files', Buffer.from('not an image'), {
        filename: 'script.txt',
        contentType: 'text/plain',
      });
    expect(invalidTypeRes.status).toBe(400);
    expect(invalidTypeRes.body.code).toBe('INVALID_FILE_TYPE');

    const pngBytes = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64'
    );

    const forbiddenTypeRes = await request(app)
      .post(`/api/complaints/${IDS.complaint1}/attachments`)
      .set('Authorization', `Bearer ${studentAToken}`)
      .field('attachmentType', 'completion_evidence')
      .attach('files', pngBytes, { filename: 'photo.png', contentType: 'image/png' });
    expect(forbiddenTypeRes.status).toBe(403);

    const uploadRes = await request(app)
      .post(`/api/complaints/${IDS.complaint1}/attachments`)
      .set('Authorization', `Bearer ${studentAToken}`)
      .field('attachmentType', 'issue')
      .attach('files', pngBytes, { filename: 'issue.png', contentType: 'image/png' });
    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.data).toHaveLength(1);

    const attachmentId = uploadRes.body.data[0].id;

    const otherStudentGet = await request(app)
      .get(`/api/complaints/${IDS.complaint1}/attachments/${attachmentId}/file`)
      .set('Authorization', `Bearer ${studentBToken}`);
    expect(otherStudentGet.status).toBe(403);

    const ownerGet = await request(app)
      .get(`/api/complaints/${IDS.complaint1}/attachments/${attachmentId}/file`)
      .set('Authorization', `Bearer ${studentAToken}`);
    expect(ownerGet.status).toBe(200);
  });

  it('lists and marks user notifications as read', async () => {
    const studentAToken = tokenFor(state.users[0]);
    const studentBToken = tokenFor(state.users[1]);
    const staffToken = tokenFor(state.users[2]);

    await request(app)
      .post(`/api/complaints/${IDS.complaint1}/comments`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ body: 'Replaced faulty starter', isInternal: false });

    const listRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${studentAToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.meta.unreadCount).toBe(1);

    const notificationId = listRes.body.data[0].id;

    const forbiddenMark = await request(app)
      .patch(`/api/notifications/${notificationId}/read`)
      .set('Authorization', `Bearer ${studentBToken}`);
    expect(forbiddenMark.status).toBe(404);

    const readRes = await request(app)
      .patch(`/api/notifications/${notificationId}/read`)
      .set('Authorization', `Bearer ${studentAToken}`);
    expect(readRes.status).toBe(200);
    expect(readRes.body.data.isRead).toBe(true);

    const readAllRes = await request(app)
      .patch('/api/notifications/read-all')
      .set('Authorization', `Bearer ${studentAToken}`);
    expect(readAllRes.status).toBe(200);
    expect(readAllRes.body.data.updatedCount).toBe(0);
  });
});
