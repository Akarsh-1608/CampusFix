import mongoose from 'mongoose';

const complaintCommentSchema = new mongoose.Schema(
  {
    complaintId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    isInternal: {
      type: Boolean,
      default: false,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

complaintCommentSchema.index({ complaintId: 1, createdAt: 1 });

export const ComplaintComment =
  mongoose.models.ComplaintComment ||
  mongoose.model('ComplaintComment', complaintCommentSchema);
