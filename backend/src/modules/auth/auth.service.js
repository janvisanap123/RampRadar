import { College, User } from '../../models/index.js';
import { recordAudit } from '../../services/audit.service.js';
import { ApiError } from '../../utils/apiError.js';
import { ROLES } from '../../utils/constants.js';
import {
  generateRandomToken,
  hashPassword,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyPassword,
  verifyRefreshToken,
} from '../../utils/security.js';

async function issueAuthSession(user) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  user.lastLoginAt = new Date();
  await user.save();
  return { accessToken, refreshToken, user: user.toSafeJSON() };
}

export async function registerStudent({ fullName, email, password, collegeId, department }) {
  const college = await College.findById(collegeId);
  if (!college || college.verificationStatus !== 'approved') {
    throw ApiError.badRequest(
      'Selected college is not available for student registration.',
      undefined,
      'COLLEGE_UNAVAILABLE',
    );
  }

  const existing = await User.findOne({ email });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists.', 'EMAIL_EXISTS');
  }

  const passwordHash = await hashPassword(password);
  const user = await User.create({
    fullName,
    email,
    passwordHash,
    role: ROLES.STUDENT, // Public sign-up is strictly limited to Student role
    collegeId: college._id,
    department,
    accountStatus: 'active',
  });

  await recordAudit({
    user,
    collegeId: college._id,
    action: 'student_registered',
    entityType: 'user',
    entityId: user._id,
  });

  return issueAuthSession(user);
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash +refreshTokenHash');
  if (!user) {
    throw ApiError.unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    throw ApiError.unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  if (user.accountStatus !== 'active') {
    throw ApiError.forbidden(`Account is ${user.accountStatus}.`, 'ACCOUNT_INACTIVE');
  }

  await recordAudit({
    user,
    collegeId: user.collegeId,
    action: 'user_logged_in',
    entityType: 'user',
    entityId: user._id,
  });

  return issueAuthSession(user);
}

export async function refreshSession(refreshToken) {
  if (!refreshToken) {
    throw ApiError.unauthorized('Refresh token missing.', 'REFRESH_TOKEN_MISSING');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    throw ApiError.unauthorized('Refresh token is invalid or expired.', 'REFRESH_TOKEN_INVALID');
  }

  const user = await User.findById(decoded.sub).select('+refreshTokenHash');
  if (!user || !user.refreshTokenHash || user.refreshTokenHash !== hashToken(refreshToken)) {
    throw ApiError.unauthorized('Refresh token has been revoked.', 'REFRESH_TOKEN_REVOKED');
  }
  if (user.accountStatus !== 'active') {
    throw ApiError.forbidden(`Account is ${user.accountStatus}.`);
  }

  return issueAuthSession(user);
}

export async function logoutUser(user) {
  await User.findByIdAndUpdate(user._id, { refreshTokenHash: null });
  await recordAudit({
    user,
    collegeId: user.collegeId,
    action: 'user_logged_out',
    entityType: 'user',
    entityId: user._id,
  });
}

export async function requestPasswordReset(email) {
  const user = await User.findOne({ email }).select('+passwordResetTokenHash +passwordResetExpiresAt');
  // Return generic message regardless of existence to prevent user enumeration
  if (!user) return { requested: true, emailDeliveryConfigured: false };

  const rawToken = generateRandomToken(24);
  user.passwordResetTokenHash = hashToken(rawToken);
  user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();

  await recordAudit({
    user,
    collegeId: user.collegeId,
    action: 'password_reset_requested',
    entityType: 'user',
    entityId: user._id,
  });

  // Note: Email SMTP delivery is not configured in this environment.
  // We never log or expose raw reset tokens in production.
  return {
    requested: true,
    emailDeliveryConfigured: false,
    ...(process.env.NODE_ENV === 'test' ? { testResetToken: rawToken } : {}),
  };
}

export async function resetPassword({ token, newPassword }) {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() },
  }).select('+passwordHash +passwordResetTokenHash +passwordResetExpiresAt +refreshTokenHash');

  if (!user) {
    throw ApiError.badRequest('Password reset token is invalid or has expired.', undefined, 'RESET_TOKEN_INVALID');
  }

  user.passwordHash = await hashPassword(newPassword);
  user.passwordResetTokenHash = null;
  user.passwordResetExpiresAt = null;
  user.refreshTokenHash = null; // Revoke all old refresh sessions
  await user.save();

  await recordAudit({
    user,
    collegeId: user.collegeId,
    action: 'password_reset_completed',
    entityType: 'user',
    entityId: user._id,
  });

  return { reset: true };
}
