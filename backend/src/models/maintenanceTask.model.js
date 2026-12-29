import mongoose from 'mongoose';
import { MAINTENANCE_STATUSES, SEVERITY_LEVELS } from '../utils/constants.js';

const evidencePhotoSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    storageKey: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const repairNoteSchema = new mongoose.Schema(
  {
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    authorRole: { type: String, required: true },
    note: { type: String, required: true, trim: true, maxlength: 1000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const maintenanceTaskSchema = new mongoose.Schema(
  {
    reportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Report',
      required: true,
      index: true,
    },
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'College',
      required: true,
      index: true,
    },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assignedStaffId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    priority: { type: String, enum: SEVERITY_LEVELS, default: 'medium' },
    taskDescription: { type: String, required: true, trim: true, maxlength: 1500 },
    currentStatus: {
      type: String,
      enum: MAINTENANCE_STATUSES.filter((s) => s !== 'not_assigned'),
      default: 'assigned',
      index: true,
    },
    repairNotes: [repairNoteSchema],
    beforeImages: [evidencePhotoSchema],
    afterImages: [evidencePhotoSchema],
    assignedDate: { type: Date, default: Date.now },
    dueDate: { type: Date, default: null },
    completionSubmittedAt: { type: Date, default: null },
    completionDate: { type: Date, default: null },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, versionKey: false },
);

maintenanceTaskSchema.index({ collegeId: 1, assignedStaffId: 1, currentStatus: 1 });

export const MaintenanceTask = mongoose.model('MaintenanceTask', maintenanceTaskSchema);
