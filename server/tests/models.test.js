import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import { User } from '../src/models/User.js';
import { Building } from '../src/models/Building.js';
import { Complaint } from '../src/models/Complaint.js';
import { ComplaintComment } from '../src/models/ComplaintComment.js';
import { Notification } from '../src/models/Notification.js';
import { AuditLog } from '../src/models/AuditLog.js';

describe('Mongoose Schema & ObjectId Model Validation', () => {
  it('validates User schema roles and required fields', async () => {
    const validUser = new User({
      fullName: 'Aarav Patel',
      email: 'AARAV@CAMPUSFIX.EDU',
      passwordHash: 'hashed_pw',
      role: 'student',
    });
    await expect(validUser.validate()).resolves.toBeUndefined();
    expect(validUser.email).toBe('aarav@campusfix.edu');

    const invalidRoleUser = new User({
      fullName: 'Invalid',
      email: 'bad@campusfix.edu',
      passwordHash: 'hashed_pw',
      role: 'superadmin',
    });
    await expect(invalidRoleUser.validate()).rejects.toThrow();
  });

  it('validates Building schema types and uppercases code', async () => {
    const building = new Building({
      name: 'Aryabhatta Hostel',
      code: 'hostel-a',
      type: 'hostel',
      floors: 5,
    });
    await expect(building.validate()).resolves.toBeUndefined();
    expect(building.code).toBe('HOSTEL-A');
  });

  it('validates Complaint ObjectId references and embedded subdocuments', async () => {
    const buildingId = new mongoose.Types.ObjectId();
    const userId = new mongoose.Types.ObjectId();

    const complaint = new Complaint({
      ticketNumber: 'CMP-2026-00001',
      title: 'Broken fan in room 101',
      description: 'Ceiling fan regulator is burned out.',
      category: 'Electrical',
      priority: 'High',
      buildingId,
      createdBy: userId,
      statusHistory: [
        {
          fromStatus: null,
          toStatus: 'Submitted',
          changedBy: userId,
          note: 'Initial submission',
        },
      ],
    });

    await expect(complaint.validate()).resolves.toBeUndefined();
    expect(complaint.buildingId).toBeInstanceOf(mongoose.Types.ObjectId);
    expect(complaint.createdBy).toBeInstanceOf(mongoose.Types.ObjectId);
    expect(complaint.statusHistory).toHaveLength(1);
  });

  it('validates ComplaintComment, Notification, and AuditLog schemas', async () => {
    const complaintId = new mongoose.Types.ObjectId();
    const userId = new mongoose.Types.ObjectId();

    const comment = new ComplaintComment({
      complaintId,
      userId,
      body: 'Checking wiring panel',
      isInternal: true,
    });
    await expect(comment.validate()).resolves.toBeUndefined();

    const notification = new Notification({
      userId,
      complaintId,
      type: 'COMPLAINT_ASSIGNED',
      title: 'Assigned',
      message: 'You were assigned a ticket.',
    });
    await expect(notification.validate()).resolves.toBeUndefined();

    const audit = new AuditLog({
      actorId: userId,
      action: 'COMPLAINT_CREATED',
      entityType: 'complaint',
      entityId: complaintId,
    });
    await expect(audit.validate()).resolves.toBeUndefined();
  });
});
