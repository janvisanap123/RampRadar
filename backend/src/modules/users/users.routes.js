import { Router } from 'express';
import { z } from 'zod';
import { College, User } from '../../models/index.js';
import {
  assertCollegeAccess,
  requireAuth,
  requireRole,
} from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { recordAudit } from '../../services/audit.service.js';
import { ApiError } from '../../utils/apiError.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ACCOUNT_STATUSES, ALL_ROLES, ROLES } from '../../utils/constants.js';
import { hashPassword } from '../../utils/security.js';

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  department: z.string().trim().max(120).optional(),
});

const createUserSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  role: z.enum(ALL_ROLES),
  collegeId: z.string().nullable().optional(),
  department: z.string().trim().max(120).optional().default(''),
});

const updateUserStatusSchema = z.object({
  accountStatus: z.enum(ACCOUNT_STATUSES).optional(),
  role: z.enum(ALL_ROLES).optional(),
});

const router = Router();
router.use(requireAuth);

router.get('/profile', asyncHandler(async (req, res) => {
  return sendSuccess(res, { message: 'Profile retrieved.', data: req.user.toSafeJSON() });
}));

router.patch('/profile', validate(updateProfileSchema), asyncHandler(async (req, res) => {
  if (req.body.fullName !== undefined) req.user.fullName = req.body.fullName;
  if (req.body.department !== undefined) req.user.department = req.body.department;
  await req.user.save();
  return sendSuccess(res, { message: 'Profile updated.', data: req.user.toSafeJSON() });
}));

// Platform Admin lists all users; College Management lists ONLY their own college users
router.get(
  '/',
  requireRole(ROLES.PLATFORM_ADMIN, ROLES.COLLEGE_MANAGEMENT),
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.user.role === ROLES.COLLEGE_MANAGEMENT) {
      filter.collegeId = req.user.collegeId;
    } else if (req.query.collegeId) {
      filter.collegeId = req.query.collegeId;
    }
    if (req.query.role && ALL_ROLES.includes(req.query.role)) {
      filter.role = req.query.role;
    }

    const users = await User.find(filter).sort({ createdAt: -1 });
    return sendSuccess(res, {
      message: 'Users retrieved.',
      data: users.map((u) => u.toSafeJSON()),
    });
  }),
);

// Platform Admin can create any role; College Management can register maintenance staff in their college
router.post(
  '/',
  requireRole(ROLES.PLATFORM_ADMIN, ROLES.COLLEGE_MANAGEMENT),
  validate(createUserSchema),
  asyncHandler(async (req, res) => {
    const isMgmt = req.user.role === ROLES.COLLEGE_MANAGEMENT;
    if (isMgmt && req.body.role !== ROLES.MAINTENANCE_STAFF) {
      throw ApiError.forbidden('College Management may only register maintenance staff accounts.');
    }

    const targetCollegeId = isMgmt ? req.user.collegeId : req.body.collegeId || null;
    if (req.body.role !== ROLES.PLATFORM_ADMIN) {
      if (!targetCollegeId) {
        throw ApiError.badRequest('collegeId is required for non-platform-admin accounts.');
      }
      const college = await College.findById(targetCollegeId);
      if (!college) throw ApiError.notFound('Target college not found.');
    }

    const exists = await User.findOne({ email: req.body.email });
    if (exists) throw ApiError.conflict('Email is already registered.', 'EMAIL_EXISTS');

    const user = await User.create({
      fullName: req.body.fullName,
      email: req.body.email,
      passwordHash: await hashPassword(req.body.password),
      role: req.body.role,
      collegeId: req.body.role === ROLES.PLATFORM_ADMIN ? null : targetCollegeId,
      department: req.body.department,
      accountStatus: 'active',
    });

    if (req.body.role === ROLES.COLLEGE_MANAGEMENT && targetCollegeId) {
      await College.findByIdAndUpdate(targetCollegeId, {
        $addToSet: { administratorIds: user._id },
      });
    }

    await recordAudit({
      user: req.user,
      collegeId: user.collegeId,
      action: 'user_created',
      entityType: 'user',
      entityId: user._id,
      metadata: { role: user.role },
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'User account created.',
      data: user.toSafeJSON(),
    });
  }),
);

router.patch(
  '/:id/status',
  requireRole(ROLES.PLATFORM_ADMIN, ROLES.COLLEGE_MANAGEMENT),
  validate(updateUserStatusSchema),
  asyncHandler(async (req, res) => {
    const target = await User.findById(req.params.id);
    if (!target) throw ApiError.notFound('User not found.');
    assertCollegeAccess(req.user, target.collegeId);

    if (req.user.role === ROLES.COLLEGE_MANAGEMENT) {
      if (target.role !== ROLES.MAINTENANCE_STAFF && target.role !== ROLES.STUDENT) {
        throw ApiError.forbidden('College Management cannot modify administrator accounts.');
      }
      if (req.body.role && req.body.role !== target.role) {
        throw ApiError.forbidden('Only Platform Admin can change user roles.');
      }
    }

    if (req.body.accountStatus) target.accountStatus = req.body.accountStatus;
    if (req.body.role && req.user.role === ROLES.PLATFORM_ADMIN) target.role = req.body.role;
    await target.save();

    await recordAudit({
      user: req.user,
      collegeId: target.collegeId,
      action: 'user_updated',
      entityType: 'user',
      entityId: target._id,
      metadata: req.body,
    });

    return sendSuccess(res, { message: 'User account updated.', data: target.toSafeJSON() });
  }),
);

export default router;
