import mongoose from 'mongoose';
import {
  ISSUE_CATEGORIES,
  MAINTENANCE_STATUSES,
  SEVERITY_LEVELS,
  VERIFICATION_STATUSES,
} from '../utils/constants.js';

const statusHistorySchema = new mongoose.Schema(
  {
    previousStatus: { type: String, default: null },
    newStatus: { type: String, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    changedByRole: { type: String, required: true },
    note: { type: String, trim: true, default: '' },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const reportSchema = new mongoose.Schema(
  {
    reporterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'College',
      required: true,
      index: true,
    },
    buildingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Building', default: null },
    locationId: { type: mongoose.Schema.Types.ObjectId, ref: 'CampusLocation', default: null },
    pathwayId: { type: mongoose.Schema.Types.ObjectId, ref: 'CampusPathway', default: null },

    title: { type: String, required: true, trim: true, maxlength: 180 },
    locationText: { type: String, trim: true, default: '' },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    issueCategory: { type: String, enum: ISSUE_CATEGORIES, default: 'other', index: true },
    severity: { type: String, enum: SEVERITY_LEVELS, default: 'medium', index: true },

    imageUrl: { type: String, default: null },
    imageMetadata: {
      storageKey: { type: String, default: null },
      originalName: { type: String, default: null },
      mimeType: { type: String, default: null },
      sizeBytes: { type: Number, default: null },
      uploadedAt: { type: Date, default: null },
    },

    // Verified coordinates captured via browser GPS, optional photo EXIF, or manual pin
    latitude: { type: Number, min: -90, max: 90, default: null },
    longitude: { type: Number, min: -180, max: 180, default: null },
    locationAccuracy: { type: Number, min: 0, default: null },
    locationCapturedAt: { type: Date, default: null },
    locationSource: {
      type: String,
      enum: ['gps', 'exif', 'manual', 'none'],
      default: 'none',
    },
    exifLocation: {
      latitude: { type: Number, min: -90, max: 90, default: null },
      longitude: { type: Number, min: -180, max: 180, default: null },
    },
    manualOverride: { type: Boolean, default: false },
    withinCampusBoundary: { type: Boolean, default: null },

    // Strictly separate AI prediction reference from human-verified fields
    latestAiAnalysisId: { type: mongoose.Schema.Types.ObjectId, ref: 'AIAnalysis', default: null },

    verificationStatus: {
      type: String,
      enum: VERIFICATION_STATUSES,
      default: 'submitted',
      index: true,
    },
    maintenanceStatus: {
      type: String,
      enum: MAINTENANCE_STATUSES,
      default: 'not_assigned',
      index: true,
    },
    blocksPathway: { type: Boolean, default: false },
    isVerifiedFact: { type: Boolean, default: false },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    verifiedAt: { type: Date, default: null },
    managementNotes: { type: String, trim: true, default: '' },
    rejectionReason: { type: String, trim: true, default: '' },
    resolvedAt: { type: Date, default: null },

    statusHistory: [statusHistorySchema],
  },
  { timestamps: true, versionKey: false },
);

reportSchema.index({ collegeId: 1, verificationStatus: 1, createdAt: -1 });
reportSchema.index({ collegeId: 1, latitude: 1, longitude: 1 });

export const Report = mongoose.model('Report', reportSchema);
