import mongoose from 'mongoose';
import { ROLE_VALUES } from '../utils/constants.js';

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 255,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ROLE_VALUES,
      default: 'student',
      required: true,
      index: true,
    },
    department: {
      type: String,
      trim: true,
      maxlength: 120,
      default: null,
    },
    hostel: {
      type: String,
      trim: true,
      maxlength: 120,
      default: null,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: null,
    },
    studentId: {
      type: String,
      trim: true,
      maxlength: 50,
      default: null,
    },
    staffSpecialization: {
      type: String,
      trim: true,
      maxlength: 100,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index(
  { studentId: 1 },
  {
    unique: true,
    partialFilterExpression: { studentId: { $type: 'string' } },
  }
);

export const User = mongoose.models.User || mongoose.model('User', userSchema);
