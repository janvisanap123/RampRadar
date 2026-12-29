import mongoose from 'mongoose';
import { LOCATION_TYPES } from '../utils/constants.js';

const campusLocationSchema = new mongoose.Schema(
  {
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'College',
      required: true,
      index: true,
    },
    buildingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Building',
      default: null,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    locationType: { type: String, enum: LOCATION_TYPES, required: true, index: true },
    latitude: { type: Number, min: -90, max: 90, default: null },
    longitude: { type: Number, min: -180, max: 180, default: null },
    floor: { type: Number, default: 0 },
    qrCheckpointCode: { type: String, trim: true, default: null },
    accessibilityInfo: {
      hasRamp: { type: Boolean, default: false },
      hasElevator: { type: Boolean, default: false },
      hasTactilePaving: { type: Boolean, default: false },
      isStepFree: { type: Boolean, default: false },
      notes: { type: String, trim: true, default: '' },
    },
    isVerified: { type: Boolean, default: false },
    lastVerifiedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

campusLocationSchema.index({ collegeId: 1, latitude: 1, longitude: 1 });
campusLocationSchema.index({ collegeId: 1, qrCheckpointCode: 1 }, { sparse: true });

export const CampusLocation = mongoose.model('CampusLocation', campusLocationSchema);
