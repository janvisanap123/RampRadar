import mongoose from 'mongoose';

const buildingSchema = new mongoose.Schema(
  {
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'College',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    code: { type: String, required: true, uppercase: true, trim: true, maxlength: 30 },
    coordinates: {
      lat: { type: Number, min: -90, max: 90, default: null },
      lng: { type: Number, min: -180, max: 180, default: null },
    },
    floors: { type: Number, min: 1, max: 100, default: 1 },
    hasElevator: { type: Boolean, default: false },
    hasAccessibleEntrance: { type: Boolean, default: false },
    hasAccessibleWashroom: { type: Boolean, default: false },
    accessibilityNotes: { type: String, trim: true, default: '' },
    isVerified: { type: Boolean, default: false },
    lastVerifiedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

buildingSchema.index({ collegeId: 1, code: 1 }, { unique: true });

export const Building = mongoose.model('Building', buildingSchema);
