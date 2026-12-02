import { ComplaintComment } from '../models/ComplaintComment.js';

export function toCommentDto(doc) {
  if (!doc) return null;
  const author = doc.userId && typeof doc.userId === 'object' ? doc.userId : null;
  return {
    id: String(doc._id || doc.id),
    complaintId: String(doc.complaintId),
    userId: author ? String(author._id) : String(doc.userId),
    authorName: author?.fullName || doc.authorName || null,
    authorRole: author?.role || doc.authorRole || null,
    body: doc.body,
    isInternal: doc.isInternal,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function createComment({ complaintId, userId, body, isInternal = false }) {
  const created = await ComplaintComment.create({
    complaintId,
    userId,
    body,
    isInternal,
  });

  const populated = await ComplaintComment.findById(created._id)
    .populate('userId', 'fullName role')
    .lean();

  return toCommentDto(populated);
}

export async function listCommentsByComplaintId(complaintId, includeInternal = false) {
  const filter = { complaintId };
  if (!includeInternal) {
    filter.isInternal = false;
  }

  const docs = await ComplaintComment.find(filter)
    .populate('userId', 'fullName role')
    .sort({ createdAt: 1 })
    .lean();

  return docs.map(toCommentDto);
}
