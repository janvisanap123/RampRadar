import mongoose from 'mongoose';
import { ACCOUNT_STATUSES, ALL_ROLES } from '../utils/constants.js';

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ALL_ROLES, required: true, index: true },
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'College',
      default: null,
      index: true,
    },
    department: { type: String, trim: true, default: '' },
    profileImageUrl: { type: String, default: null },
    accountStatus: { type: String, enum: ACCOUNT_STATUSES, default: 'active', index: true },
    emailVerified: { type: Boolean, default: false },
    refreshTokenHash: { type: String, default: null, select: false },
    passwordResetTokenHash: { type: String, default: null, select: false },
    passwordResetExpiresAt: { type: Date, default: null, select: false },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

userSchema.index({ collegeId: 1, role: 1 });

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: String(this._id),
    fullName: this.fullName,
    email: this.email,
    role: this.role,
    collegeId: this.collegeId ? String(this.collegeId) : null,
    department: this.department,
    profileImageUrl: this.profileImageUrl,
    accountStatus: this.accountStatus,
    emailVerified: this.emailVerified,
    lastLoginAt: this.lastLoginAt,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const User = mongoose.model('User', userSchema);
