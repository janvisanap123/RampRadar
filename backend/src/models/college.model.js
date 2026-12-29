import mongoose from 'mongoose';
import { COLLEGE_STATUSES } from '../utils/constants.js';

const collegeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 180 },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    address: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    country: { type: String, trim: true, default: 'India' },
    campusCenter: {
      lat: { type: Number, min: -90, max: 90, default: null },
      lng: { type: Number, min: -180, max: 180, default: null },
    },
    boundary: {
      minLat: { type: Number, min: -90, max: 90, default: null },
      maxLat: { type: Number, min: -90, max: 90, default: null },
      minLng: { type: Number, min: -180, max: 180, default: null },
      maxLng: { type: Number, min: -180, max: 180, default: null },
    },
    administratorIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    accessibilityContactEmail: { type: String, trim: true, lowercase: true, default: '' },
    verificationStatus: { type: String, enum: COLLEGE_STATUSES, default: 'pending', index: true },
    notes: { type: String, trim: true, default: '' },
    isPilotDataUnverified: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, versionKey: false },
);

export const College = mongoose.model('College', collegeSchema);
