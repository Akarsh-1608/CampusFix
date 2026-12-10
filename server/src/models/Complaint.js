import mongoose from 'mongoose';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} from '../utils/constants.js';

const ALL_STATUSES = Object.values(COMPLAINT_STATUSES);

const assignmentSubSchema = new mongoose.Schema(
  {
    staffId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'reassigned', 'completed'],
      default: 'pending',
      required: true,
    },
    rejectionReason: {
      type: String,
      default: null,
    },
    notes: {
      type: String,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
    assignedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    respondedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: true }
);

const statusHistorySubSchema = new mongoose.Schema(
  {
    fromStatus: {
      type: String,
      default: null,
    },
    toStatus: {
      type: String,
      enum: ALL_STATUSES,
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    note: {
      type: String,
      default: null,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  { _id: true }
);

const attachmentSubSchema = new mongoose.Schema(
  {
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    attachmentType: {
      type: String,
      enum: ['issue', 'completion_evidence'],
      default: 'issue',
      required: true,
    },
    fileName: {
      type: String,
      required: true,
    },
    filePath: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
      min: 1,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  { _id: true }
);

const complaintSchema = new mongoose.Schema(
  {
    ticketNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    category: {
      type: String,
      enum: COMPLAINT_CATEGORIES,
      required: true,
      index: true,
    },
    priority: {
      type: String,
      enum: COMPLAINT_PRIORITIES,
      default: 'Medium',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ALL_STATUSES,
      default: COMPLAINT_STATUSES.SUBMITTED,
      required: true,
      index: true,
    },
    buildingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Building',
      default: null,
      index: true,
    },
    buildingName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: null,
    },
    hostelOrDepartment: {
      type: String,
      trim: true,
      maxlength: 120,
      default: null,
    },
    floor: {
      type: String,
      trim: true,
      maxlength: 30,
      default: null,
    },
    roomNumber: {
      type: String,
      trim: true,
      maxlength: 30,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    resolutionNotes: {
      type: String,
      default: null,
    },
    dueAt: {
      type: Date,
      default: null,
      index: true,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    reopenedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    assignments: {
      type: [assignmentSubSchema],
      default: [],
    },
    statusHistory: {
      type: [statusHistorySubSchema],
      default: [],
    },
    attachments: {
      type: [attachmentSubSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

complaintSchema.index({ createdAt: -1 });
complaintSchema.index({ createdBy: 1, updatedAt: -1 });
complaintSchema.index({ assignedTo: 1, updatedAt: -1 });

export const Complaint =
  mongoose.models.Complaint || mongoose.model('Complaint', complaintSchema);
