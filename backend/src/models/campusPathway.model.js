import mongoose from 'mongoose';
import {
  ACCESSIBILITY_STATUSES,
  OBSTRUCTION_STATUSES,
  PATHWAY_TYPES,
  SURFACE_CONDITIONS,
} from '../utils/constants.js';

const campusPathwaySchema = new mongoose.Schema(
  {
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'College',
      required: true,
      index: true,
    },
    startLocationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CampusLocation',
      required: true,
    },
    endLocationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CampusLocation',
      required: true,
    },
    bidirectional: { type: Boolean, default: true },
    distanceMeters: { type: Number, required: true, min: 1 },
    pathwayType: { type: String, enum: PATHWAY_TYPES, required: true },
    slopeInfo: { type: String, trim: true, default: '' },
    surfaceCondition: { type: String, enum: SURFACE_CONDITIONS, default: 'smooth_paved' },
    widthMeters: { type: Number, min: 0.3, max: 50, default: 1.5 },
    hasRamp: { type: Boolean, default: false },
    hasElevator: { type: Boolean, default: false },
    accessibilityStatus: {
      type: String,
      enum: ACCESSIBILITY_STATUSES,
      default: 'accessible',
      index: true,
    },
    obstructionStatus: {
      type: String,
      enum: OBSTRUCTION_STATUSES,
      default: 'clear',
      index: true,
    },
    activeBlockingReportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Report',
      default: null,
    },
    notes: { type: String, trim: true, default: '' },
    isVerified: { type: Boolean, default: false },
    lastVerifiedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

campusPathwaySchema.index({ collegeId: 1, startLocationId: 1, endLocationId: 1 });

export const CampusPathway = mongoose.model('CampusPathway', campusPathwaySchema);
