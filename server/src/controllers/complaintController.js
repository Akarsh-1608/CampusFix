import * as complaintService from '../services/complaintService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendCreated, sendSuccess } from '../utils/response.js';

function extractRequestMeta(req) {
  return {
    ipAddress: req.ip || req.socket?.remoteAddress || null,
    userAgent: req.get('user-agent') || null,
  };
}

export const createComplaint = asyncHandler(async (req, res) => {
  const complaint = await complaintService.createNewComplaint(
    req.user,
    req.body,
    extractRequestMeta(req)
  );
  return sendCreated(res, complaint, 'Complaint submitted successfully');
});

export const listComplaints = asyncHandler(async (req, res) => {
  const result = await complaintService.getComplaintsList(req.user, req.query);
  return sendSuccess(
    res,
    result.items,
    'Complaints retrieved',
    200,
    {
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    }
  );
});

export const getComplaintById = asyncHandler(async (req, res) => {
  const complaint = await complaintService.getComplaintDetails(req.user, req.params.id);
  return sendSuccess(res, complaint, 'Complaint details retrieved');
});

export const updateComplaint = asyncHandler(async (req, res) => {
  const updated = await complaintService.updateComplaint(
    req.user,
    req.params.id,
    req.body,
    extractRequestMeta(req)
  );
  return sendSuccess(res, updated, 'Complaint updated successfully');
});

export const assignComplaint = asyncHandler(async (req, res) => {
  const updated = await complaintService.assignComplaintToStaff(
    req.user,
    req.params.id,
    req.body,
    extractRequestMeta(req)
  );
  return sendSuccess(res, updated, 'Complaint assigned successfully');
});

export const respondAssignment = asyncHandler(async (req, res) => {
  const updated = await complaintService.respondToAssignment(
    req.user,
    req.params.id,
    req.body,
    extractRequestMeta(req)
  );
  return sendSuccess(res, updated, `Assignment ${req.body.decision}`);
});

export const transitionStatus = asyncHandler(async (req, res) => {
  const updated = await complaintService.transitionComplaintStatus(
    req.user,
    req.params.id,
    req.body,
    extractRequestMeta(req)
  );
  return sendSuccess(res, updated, 'Complaint status updated');
});

export const reopenComplaint = asyncHandler(async (req, res) => {
  const updated = await complaintService.reopenComplaint(
    req.user,
    req.params.id,
    req.body,
    extractRequestMeta(req)
  );
  return sendSuccess(res, updated, 'Complaint reopened successfully');
});

export const addComment = asyncHandler(async (req, res) => {
  const comment = await complaintService.addComplaintComment(
    req.user,
    req.params.id,
    req.body,
    extractRequestMeta(req)
  );
  return sendCreated(res, comment, 'Comment added successfully');
});

export const uploadAttachments = asyncHandler(async (req, res) => {
  const attachments = await complaintService.addComplaintAttachments(
    req.user,
    req.params.id,
    req.files,
    req.body,
    extractRequestMeta(req)
  );
  return sendCreated(res, attachments, 'Files uploaded successfully');
});

export const downloadAttachmentFile = asyncHandler(async (req, res) => {
  const fileInfo = await complaintService.getAttachmentFile(
    req.user,
    req.params.id,
    req.params.attachmentId
  );
  res.setHeader('Content-Type', fileInfo.mimeType);
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(fileInfo.fileName)}"`);
  return res.sendFile(fileInfo.absolutePath);
});
