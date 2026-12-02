import mongoose from 'mongoose';
import { BUILDING_TYPES } from '../utils/constants.js';

const buildingSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 30,
    },
    type: {
      type: String,
      enum: BUILDING_TYPES,
      required: true,
      index: true,
    },
    floors: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
      max: 100,
    },
    locationDescription: {
      type: String,
      trim: true,
      maxlength: 500,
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

export const Building = mongoose.models.Building || mongoose.model('Building', buildingSchema);
