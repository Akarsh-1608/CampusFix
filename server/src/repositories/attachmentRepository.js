import { Complaint } from '../models/Complaint.js';

export function toAttachmentDto(att, complaintId) {
  if (!att) return null;
  const uploader =
    att.uploadedBy && typeof att.uploadedBy === 'object' ? att.uploadedBy : null;
  return {
    id: String(att._id || att.id),
    complaintId: String(complaintId || att.complaintId),
    uploadedBy: uploader ? String(uploader._id) : String(att.uploadedBy),
    uploaderName: uploader?.fullName || att.uploaderName || null,
    attachmentType: att.attachmentType,
    fileName: att.fileName,
    mimeType: att.mimeType,
    fileSize: att.fileSize,
    createdAt: att.createdAt,
  };
}

export async function createAttachment({
  complaintId,
  uploadedBy,
  attachmentType,
  fileName,
  filePath,
  mimeType,
  fileSize,
}) {
  const updated = await Complaint.findByIdAndUpdate(
    complaintId,
    {
      $push: {
        attachments: {
          uploadedBy,
          attachmentType,
          fileName,
          filePath,
          mimeType,
          fileSize,
          createdAt: new Date(),
        },
      },
    },
    { new: true }
  ).lean();

  if (!updated || !updated.attachments?.length) {
    return null;
  }

  const created = updated.attachments[updated.attachments.length - 1];
  return toAttachmentDto(created, complaintId);
}

export async function listAttachmentsByComplaintId(complaintId) {
  const doc = await Complaint.findById(complaintId)
    .select('attachments')
    .populate('attachments.uploadedBy', 'fullName')
    .lean();

  if (!doc || !doc.attachments) return [];

  return [...doc.attachments]
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .map((att) => toAttachmentDto(att, complaintId));
}

export async function findAttachmentById(attachmentId, complaintId) {
  const doc = await Complaint.findOne(
    { _id: complaintId, 'attachments._id': attachmentId },
    { 'attachments.$': 1 }
  ).lean();

  const att = doc?.attachments?.[0];
  if (!att) return null;

  return {
    id: String(att._id),
    complaintId: String(complaintId),
    uploadedBy: String(att.uploadedBy),
    attachmentType: att.attachmentType,
    fileName: att.fileName,
    filePath: att.filePath,
    mimeType: att.mimeType,
    fileSize: att.fileSize,
    createdAt: att.createdAt,
  };
}
