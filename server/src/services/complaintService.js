import fs from 'node:fs/promises';
import path from 'node:path';
import { ApiError } from '../utils/ApiError.js';
import {
  COMPLAINT_STATUSES,
  ROLES,
  VALID_STATUS_TRANSITIONS,
} from '../utils/constants.js';
import { findBuildingById, listBuildings } from '../repositories/buildingRepository.js';
import { findUserById } from '../repositories/userRepository.js';
import { createAuditLog } from '../repositories/auditLogRepository.js';
import {
  createComment,
  listCommentsByComplaintId,
} from '../repositories/commentRepository.js';
import {
  createAttachment,
  findAttachmentById,
  listAttachmentsByComplaintId,
} from '../repositories/attachmentRepository.js';
import { dispatchNotifications } from './notificationService.js';
import { emitComplaintRealtimeUpdate, emitToAdmins } from '../sockets/socketServer.js';
import { UPLOADS_DIR } from '../middleware/upload.js';
import {
  createAssignment,
  createComplaint,
  createStatusHistoryEntry,
  deactivatePreviousAssignments,
  findActiveAssignmentForStaff,
  findComplaintById,
  generateTicketNumber,
  getStatusHistoryByComplaintId,
  listAssignmentsByComplaintId,
  listComplaints,
  updateAssignmentStatus,
  updateComplaintColumns,
} from '../repositories/complaintRepository.js';

const PRIORITY_SLA_HOURS = {
  Urgent: 12,
  High: 24,
  Medium: 72,
  Low: 120,
};

function computeDefaultDueAt(priority) {
  const hours = PRIORITY_SLA_HOURS[priority] || 72;
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

function assertComplaintAccess(user, complaint) {
  if (!complaint) {
    throw new ApiError(404, 'Complaint not found', 'COMPLAINT_NOT_FOUND');
  }
  if (user.role === ROLES.ADMIN) {
    return;
  }
  if (user.role === ROLES.STUDENT && complaint.createdBy === user.id) {
    return;
  }
  if (user.role === ROLES.STAFF && complaint.assignedTo === user.id) {
    return;
  }
  throw new ApiError(403, 'You do not have access to this complaint', 'FORBIDDEN');
}

function getAllowedNextStatuses(user, complaint) {
  const validTargets = VALID_STATUS_TRANSITIONS[complaint.status] || [];

  if (user.role === ROLES.ADMIN) {
    return validTargets.filter(
      (target) => target !== COMPLAINT_STATUSES.ASSIGNED || Boolean(complaint.assignedTo)
    );
  }

  if (user.role === ROLES.STAFF && complaint.assignedTo === user.id) {
    return validTargets.filter(
      (target) =>
        target === COMPLAINT_STATUSES.IN_PROGRESS || target === COMPLAINT_STATUSES.RESOLVED
    );
  }

  return [];
}

export async function createNewComplaint(user, payload, meta = {}) {
  let resolvedBuildingId = null;
  let resolvedBuildingName = payload.buildingName ? payload.buildingName.trim() : null;

  if (payload.buildingId) {
    const building = await findBuildingById(payload.buildingId);
    if (!building || !building.isActive) {
      throw new ApiError(400, 'Selected building is invalid or inactive', 'INVALID_BUILDING');
    }
    resolvedBuildingId = building.id;
    resolvedBuildingName = building.name;
  } else if (resolvedBuildingName) {
    const normalized = resolvedBuildingName.toLowerCase();
    const candidates = await listBuildings({ search: resolvedBuildingName });
    const exactMatch = candidates.find(
      (item) =>
        item.name?.toLowerCase() === normalized || item.code?.toLowerCase() === normalized
    );
    if (exactMatch) {
      resolvedBuildingId = exactMatch.id;
      resolvedBuildingName = exactMatch.name;
    }
  } else {
    throw new ApiError(400, 'Please enter a campus building name', 'INVALID_BUILDING');
  }

  const ticketNumber = await generateTicketNumber();
  const dueAt = computeDefaultDueAt(payload.priority);

  const created = await createComplaint({
    ticketNumber,
    title: payload.title,
    description: payload.description,
    category: payload.category,
    priority: payload.priority,
    buildingId: resolvedBuildingId,
    buildingName: resolvedBuildingName,
    hostelOrDepartment: payload.hostelOrDepartment,
    floor: payload.floor,
    roomNumber: payload.roomNumber,
    createdBy: user.id,
    dueAt,
  });

  await createStatusHistoryEntry({
    complaintId: created.id,
    fromStatus: null,
    toStatus: COMPLAINT_STATUSES.SUBMITTED,
    changedBy: user.id,
    note: 'Complaint submitted by student',
  });

  await createAuditLog({
    actorId: user.id,
    action: 'COMPLAINT_CREATED',
    entityType: 'complaint',
    entityId: created.id,
    metadata: {
      ticketNumber: created.ticketNumber,
      category: created.category,
      priority: created.priority,
      buildingId: created.buildingId,
    },
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  emitToAdmins('dashboard:refresh', {
    complaintId: created.id,
    ticketNumber: created.ticketNumber,
    status: created.status,
  });

  return created;
}

export async function getComplaintsList(user, filters) {
  return listComplaints(filters, user);
}

export async function getComplaintDetails(user, complaintId) {
  const complaint = await findComplaintById(complaintId);
  assertComplaintAccess(user, complaint);

  const includeInternalComments = user.role !== ROLES.STUDENT;
  const [statusHistory, assignments, comments, attachments] = await Promise.all([
    getStatusHistoryByComplaintId(complaintId),
    listAssignmentsByComplaintId(complaintId),
    listCommentsByComplaintId(complaintId, includeInternalComments),
    listAttachmentsByComplaintId(complaintId),
  ]);

  return {
    ...complaint,
    statusHistory,
    assignments,
    comments,
    attachments,
    allowedNextStatuses: getAllowedNextStatuses(user, complaint),
  };
}

export async function updateComplaint(user, complaintId, updates, meta = {}) {
  const existing = await findComplaintById(complaintId);
  assertComplaintAccess(user, existing);

  if (user.role === ROLES.STAFF) {
    throw new ApiError(403, 'Maintenance staff cannot edit complaint details', 'FORBIDDEN');
  }

  const sanitizedUpdates = {};

  if (user.role === ROLES.STUDENT) {
    if (existing.status !== COMPLAINT_STATUSES.SUBMITTED) {
      throw new ApiError(
        400,
        'You can only edit a complaint while its status is Submitted',
        'COMPLAINT_LOCKED'
      );
    }
    const studentAllowed = [
      'title',
      'description',
      'category',
      'buildingId',
      'buildingName',
      'hostelOrDepartment',
      'floor',
      'roomNumber',
    ];
    for (const key of studentAllowed) {
      if (Object.prototype.hasOwnProperty.call(updates, key)) {
        sanitizedUpdates[key] = updates[key];
      }
    }
  } else if (user.role === ROLES.ADMIN) {
    Object.assign(sanitizedUpdates, updates);
  }

  if (sanitizedUpdates.buildingId) {
    const building = await findBuildingById(sanitizedUpdates.buildingId);
    if (!building || !building.isActive) {
      throw new ApiError(400, 'Selected building is invalid or inactive', 'INVALID_BUILDING');
    }
    sanitizedUpdates.buildingName = building.name;
  }

  const updated = await updateComplaintColumns(complaintId, sanitizedUpdates);

  await createAuditLog({
    actorId: user.id,
    action: 'COMPLAINT_UPDATED',
    entityType: 'complaint',
    entityId: complaintId,
    metadata: { updatedFields: Object.keys(sanitizedUpdates) },
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  return updated;
}

export async function assignComplaintToStaff(adminUser, complaintId, payload, meta = {}) {
  const existing = await findComplaintById(complaintId);
  if (!existing) {
    throw new ApiError(404, 'Complaint not found', 'COMPLAINT_NOT_FOUND');
  }

  if (existing.status === COMPLAINT_STATUSES.CLOSED) {
    throw new ApiError(
      400,
      'Closed complaints cannot be assigned unless reopened',
      'INVALID_STATUS_FOR_ASSIGNMENT'
    );
  }

  const staffMember = await findUserById(payload.staffId);
  if (!staffMember || staffMember.role !== ROLES.STAFF || !staffMember.isActive) {
    throw new ApiError(400, 'Selected user is not an active maintenance staff member', 'INVALID_STAFF');
  }

  await deactivatePreviousAssignments(complaintId, 'reassigned');

  await createAssignment({
    complaintId,
    staffId: payload.staffId,
    assignedBy: adminUser.id,
    notes: payload.notes || null,
  });

  const nextStatus = COMPLAINT_STATUSES.ASSIGNED;

  const columnUpdates = {
    assignedTo: payload.staffId,
    status: nextStatus,
  };
  if (payload.dueAt) {
    columnUpdates.dueAt = payload.dueAt;
  }

  const updated = await updateComplaintColumns(complaintId, columnUpdates);

  await createStatusHistoryEntry({
    complaintId,
    fromStatus: existing.status,
    toStatus: nextStatus,
    changedBy: adminUser.id,
    note: `Assigned to ${staffMember.fullName}${payload.notes ? ` — ${payload.notes}` : ''}`,
  });

  await createAuditLog({
    actorId: adminUser.id,
    action: 'COMPLAINT_ASSIGNED',
    entityType: 'complaint',
    entityId: complaintId,
    metadata: {
      staffId: staffMember.id,
      staffName: staffMember.fullName,
      previousStatus: existing.status,
      newStatus: nextStatus,
    },
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  await dispatchNotifications({
    userIds: [updated.createdBy, updated.assignedTo],
    complaintId: updated.id,
    type: 'COMPLAINT_ASSIGNED',
    title: `Ticket ${updated.ticketNumber} assigned`,
    message: `Assigned to ${updated.assigneeName || 'maintenance staff'}: ${updated.title}`,
    excludeUserId: adminUser.id,
  });

  emitComplaintRealtimeUpdate({
    complaintId: updated.id,
    ownerId: updated.createdBy,
    assignedStaffId: updated.assignedTo,
    status: updated.status,
    ticketNumber: updated.ticketNumber,
  });

  return updated;
}

export async function respondToAssignment(staffUser, complaintId, { decision, reason }, meta = {}) {
  const existing = await findComplaintById(complaintId);
  assertComplaintAccess(staffUser, existing);

  const activeAssignment = await findActiveAssignmentForStaff(complaintId, staffUser.id);
  if (!activeAssignment || activeAssignment.status !== 'pending') {
    throw new ApiError(
      400,
      'No pending assignment found for your account on this complaint',
      'NO_PENDING_ASSIGNMENT'
    );
  }

  let updated;

  if (decision === 'accepted') {
    await updateAssignmentStatus(activeAssignment.id, { status: 'accepted', isActive: true });

    updated = existing;
    if (
      existing.status === COMPLAINT_STATUSES.ASSIGNED ||
      existing.status === COMPLAINT_STATUSES.REOPENED
    ) {
      updated = await updateComplaintColumns(complaintId, {
        status: COMPLAINT_STATUSES.IN_PROGRESS,
      });

      await createStatusHistoryEntry({
        complaintId,
        fromStatus: existing.status,
        toStatus: COMPLAINT_STATUSES.IN_PROGRESS,
        changedBy: staffUser.id,
        note: `Assignment accepted by ${staffUser.fullName}`,
      });
    }

    await createAuditLog({
      actorId: staffUser.id,
      action: 'ASSIGNMENT_ACCEPTED',
      entityType: 'complaint',
      entityId: complaintId,
      metadata: { assignmentId: activeAssignment.id },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });
  } else {
    await updateAssignmentStatus(activeAssignment.id, {
      status: 'rejected',
      rejectionReason: reason,
      isActive: false,
    });

    updated = await updateComplaintColumns(complaintId, {
      assignedTo: null,
      status: COMPLAINT_STATUSES.ACKNOWLEDGED,
    });

    await createStatusHistoryEntry({
      complaintId,
      fromStatus: existing.status,
      toStatus: COMPLAINT_STATUSES.ACKNOWLEDGED,
      changedBy: staffUser.id,
      note: `Assignment rejected by ${staffUser.fullName}: ${reason}`,
    });

    await createAuditLog({
      actorId: staffUser.id,
      action: 'ASSIGNMENT_REJECTED',
      entityType: 'complaint',
      entityId: complaintId,
      metadata: { assignmentId: activeAssignment.id, reason },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });
  }

  await dispatchNotifications({
    userIds: [updated.createdBy],
    complaintId: updated.id,
    type: decision === 'accepted' ? 'ASSIGNMENT_ACCEPTED' : 'ASSIGNMENT_REJECTED',
    title: `Ticket ${updated.ticketNumber} ${decision === 'accepted' ? 'in progress' : 'awaiting reassignment'}`,
    message:
      decision === 'accepted'
        ? `${staffUser.fullName} started work on "${updated.title}".`
        : `${staffUser.fullName} returned "${updated.title}" for reassignment.`,
    excludeUserId: staffUser.id,
  });

  emitComplaintRealtimeUpdate({
    complaintId: updated.id,
    ownerId: updated.createdBy,
    assignedStaffId: updated.assignedTo || staffUser.id,
    status: updated.status,
    ticketNumber: updated.ticketNumber,
  });

  return updated;
}

export async function transitionComplaintStatus(
  user,
  complaintId,
  { status: targetStatus, note, resolutionNotes },
  meta = {}
) {
  if (user.role === ROLES.STUDENT) {
    throw new ApiError(
      403,
      'Students cannot directly change complaint status. Use reopen for resolved issues.',
      'FORBIDDEN'
    );
  }

  const existing = await findComplaintById(complaintId);
  assertComplaintAccess(user, existing);

  const allowed = getAllowedNextStatuses(user, existing);
  if (!allowed.includes(targetStatus)) {
    throw new ApiError(
      400,
      `Invalid status transition from "${existing.status}" to "${targetStatus}"`,
      'INVALID_STATUS_TRANSITION'
    );
  }

  const columnUpdates = {
    status: targetStatus,
  };

  if (resolutionNotes !== undefined) {
    columnUpdates.resolutionNotes = resolutionNotes;
  }

  if (targetStatus === COMPLAINT_STATUSES.RESOLVED) {
    const effectiveResolutionNotes = resolutionNotes ?? existing.resolutionNotes;
    if (!effectiveResolutionNotes || effectiveResolutionNotes.trim().length < 5) {
      throw new ApiError(
        400,
        'Resolution notes (at least 5 characters) are required to mark a complaint as Resolved',
        'RESOLUTION_NOTES_REQUIRED'
      );
    }
    columnUpdates.resolvedAt = new Date().toISOString();
    await deactivatePreviousAssignments(complaintId, 'completed');
  }

  if (targetStatus === COMPLAINT_STATUSES.CLOSED) {
    columnUpdates.closedAt = new Date().toISOString();
    await deactivatePreviousAssignments(complaintId, 'completed');
  }

  const updated = await updateComplaintColumns(complaintId, columnUpdates);

  await createStatusHistoryEntry({
    complaintId,
    fromStatus: existing.status,
    toStatus: targetStatus,
    changedBy: user.id,
    note: note || resolutionNotes || null,
  });

  await createAuditLog({
    actorId: user.id,
    action: 'COMPLAINT_STATUS_CHANGED',
    entityType: 'complaint',
    entityId: complaintId,
    metadata: {
      fromStatus: existing.status,
      toStatus: targetStatus,
      note: note || null,
    },
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  await dispatchNotifications({
    userIds: [updated.createdBy, updated.assignedTo],
    complaintId: updated.id,
    type: 'STATUS_CHANGED',
    title: `Ticket ${updated.ticketNumber} is now ${updated.status}`,
    message: `Status changed to ${updated.status} for "${updated.title}".`,
    excludeUserId: user.id,
  });

  emitComplaintRealtimeUpdate({
    complaintId: updated.id,
    ownerId: updated.createdBy,
    assignedStaffId: updated.assignedTo,
    status: updated.status,
    ticketNumber: updated.ticketNumber,
  });

  return updated;
}

export async function reopenComplaint(user, complaintId, { reason }, meta = {}) {
  const existing = await findComplaintById(complaintId);
  assertComplaintAccess(user, existing);

  if (user.role === ROLES.STAFF) {
    throw new ApiError(403, 'Maintenance staff cannot reopen complaints', 'FORBIDDEN');
  }

  const validNext = VALID_STATUS_TRANSITIONS[existing.status] || [];
  if (!validNext.includes(COMPLAINT_STATUSES.REOPENED)) {
    throw new ApiError(
      400,
      'Only Resolved or Closed complaints can be reopened',
      'INVALID_REOPEN_STATUS'
    );
  }

  const updated = await updateComplaintColumns(complaintId, {
    status: COMPLAINT_STATUSES.REOPENED,
    resolvedAt: null,
    closedAt: null,
    reopenedCount: (existing.reopenedCount || 0) + 1,
  });

  await createStatusHistoryEntry({
    complaintId,
    fromStatus: existing.status,
    toStatus: COMPLAINT_STATUSES.REOPENED,
    changedBy: user.id,
    note: `Reopened: ${reason}`,
  });

  await createAuditLog({
    actorId: user.id,
    action: 'COMPLAINT_REOPENED',
    entityType: 'complaint',
    entityId: complaintId,
    metadata: {
      previousStatus: existing.status,
      reason,
      reopenedCount: updated.reopenedCount,
    },
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  await dispatchNotifications({
    userIds: [updated.createdBy, updated.assignedTo],
    complaintId: updated.id,
    type: 'COMPLAINT_REOPENED',
    title: `Ticket ${updated.ticketNumber} reopened`,
    message: `Reopened: ${reason}`,
    excludeUserId: user.id,
  });

  emitComplaintRealtimeUpdate({
    complaintId: updated.id,
    ownerId: updated.createdBy,
    assignedStaffId: updated.assignedTo,
    status: updated.status,
    ticketNumber: updated.ticketNumber,
  });

  return updated;
}

export async function addComplaintComment(user, complaintId, { body, isInternal = false }, meta = {}) {
  if (user.role === ROLES.STUDENT && isInternal) {
    throw new ApiError(
      403,
      'Students cannot create internal maintenance notes',
      'FORBIDDEN'
    );
  }

  const existing = await findComplaintById(complaintId);
  assertComplaintAccess(user, existing);

  const createdComment = await createComment({
    complaintId,
    userId: user.id,
    body,
    isInternal: Boolean(isInternal),
  });

  await createAuditLog({
    actorId: user.id,
    action: 'COMPLAINT_COMMENT_ADDED',
    entityType: 'complaint',
    entityId: complaintId,
    metadata: { commentId: createdComment.id, isInternal: createdComment.isInternal },
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  const recipients = createdComment.isInternal
    ? [existing.assignedTo]
    : [existing.createdBy, existing.assignedTo];

  await dispatchNotifications({
    userIds: recipients,
    complaintId: existing.id,
    type: 'COMPLAINT_COMMENT',
    title: `New ${createdComment.isInternal ? 'work note' : 'comment'} on ${existing.ticketNumber}`,
    message: `${user.fullName}: ${body.slice(0, 120)}`,
    excludeUserId: user.id,
  });

  emitComplaintRealtimeUpdate({
    complaintId: existing.id,
    ownerId: createdComment.isInternal ? null : existing.createdBy,
    assignedStaffId: existing.assignedTo,
    status: existing.status,
    ticketNumber: existing.ticketNumber,
  });

  return createdComment;
}

async function cleanupUploadedFiles(files = []) {
  await Promise.all(
    files.map((file) => fs.unlink(file.path).catch(() => {}))
  );
}

export async function addComplaintAttachments(
  user,
  complaintId,
  files = [],
  { attachmentType = 'issue' } = {},
  meta = {}
) {
  if (!files || files.length === 0) {
    throw new ApiError(400, 'Please select at least one image file to upload', 'NO_FILES');
  }

  if (user.role === ROLES.STUDENT && attachmentType !== 'issue') {
    await cleanupUploadedFiles(files);
    throw new ApiError(
      403,
      'Students can only upload issue attachments',
      'FORBIDDEN'
    );
  }

  let existing;
  let savedAttachments;
  try {
    existing = await findComplaintById(complaintId);
    assertComplaintAccess(user, existing);

    if (existing.status === COMPLAINT_STATUSES.CLOSED && user.role === ROLES.STUDENT) {
      throw new ApiError(
        400,
        'Cannot upload attachments to a closed complaint',
        'COMPLAINT_CLOSED'
      );
    }

    savedAttachments = [];
    for (const file of files) {
      const saved = await createAttachment({
        complaintId,
        uploadedBy: user.id,
        attachmentType,
        fileName: file.originalname,
        filePath: file.filename,
        mimeType: file.mimetype,
        fileSize: file.size,
      });
      savedAttachments.push({ ...saved, uploaderName: user.fullName });
    }

    await createAuditLog({
      actorId: user.id,
      action: 'COMPLAINT_ATTACHMENTS_ADDED',
      entityType: 'complaint',
      entityId: complaintId,
      metadata: {
        count: savedAttachments.length,
        attachmentType,
      },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });
  } catch (err) {
    await cleanupUploadedFiles(files);
    throw err;
  }

  emitComplaintRealtimeUpdate({
    complaintId: existing.id,
    ownerId: existing.createdBy,
    assignedStaffId: existing.assignedTo,
    status: existing.status,
    ticketNumber: existing.ticketNumber,
  });

  return savedAttachments;
}

export async function getAttachmentFile(user, complaintId, attachmentId) {
  const complaint = await findComplaintById(complaintId);
  assertComplaintAccess(user, complaint);

  const attachment = await findAttachmentById(attachmentId, complaintId);
  if (!attachment) {
    throw new ApiError(404, 'Attachment not found', 'ATTACHMENT_NOT_FOUND');
  }

  const safeBase = path.basename(attachment.filePath);
  const absolutePath = path.resolve(UPLOADS_DIR, safeBase);
  if (!absolutePath.startsWith(UPLOADS_DIR)) {
    throw new ApiError(403, 'Invalid attachment path', 'FORBIDDEN');
  }

  try {
    await fs.access(absolutePath);
  } catch {
    throw new ApiError(404, 'Attachment file missing on server', 'FILE_NOT_FOUND');
  }

  return {
    absolutePath,
    mimeType: attachment.mimeType,
    fileName: attachment.fileName,
  };
}
