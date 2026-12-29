import { Router } from 'express';
import { z } from 'zod';
import { College } from '../../models/index.js';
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
import { COLLEGE_STATUSES, ROLES } from '../../utils/constants.js';

const collegeCreateSchema = z.object({
  name: z.string().trim().min(2).max(180),
  code: z.string().trim().min(2).max(20).toUpperCase(),
  address: z.string().trim().max(300).optional().default(''),
  city: z.string().trim().max(100).optional().default(''),
  state: z.string().trim().max(100).optional().default(''),
  country: z.string().trim().max(100).optional().default('India'),
  accessibilityContactEmail: z.string().trim().email().optional().or(z.literal('')),
  campusCenter: z
    .object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) })
    .optional(),
  boundary: z
    .object({
      minLat: z.number().min(-90).max(90),
      maxLat: z.number().min(-90).max(90),
      minLng: z.number().min(-180).max(180),
      maxLng: z.number().min(-180).max(180),
    })
    .optional(),
  isPilotDataUnverified: z.boolean().optional().default(false),
});

const collegeUpdateSchema = collegeCreateSchema.partial();
const approvalSchema = z.object({
  verificationStatus: z.enum(COLLEGE_STATUSES),
  notes: z.string().trim().max(500).optional().default(''),
});

const router = Router();

// Public endpoint: active approved colleges for Student registration dropdown
router.get('/public', asyncHandler(async (_req, res) => {
  const colleges = await College.find({ verificationStatus: 'approved' })
    .select('name code city state country campusCenter isPilotDataUnverified')
    .sort({ name: 1 })
    .lean();
  return sendSuccess(res, { message: 'Approved colleges retrieved.', data: colleges });
}));

router.use(requireAuth);

router.get('/', requireRole(ROLES.PLATFORM_ADMIN, ROLES.COLLEGE_MANAGEMENT), asyncHandler(async (req, res) => {
  const filter =
    req.user.role === ROLES.PLATFORM_ADMIN ? {} : { _id: req.user.collegeId };
  const colleges = await College.find(filter).sort({ createdAt: -1 }).lean();
  return sendSuccess(res, { message: 'Colleges retrieved.', data: colleges });
}));

router.post('/', requireRole(ROLES.PLATFORM_ADMIN), validate(collegeCreateSchema), asyncHandler(async (req, res) => {
  const college = await College.create({
    ...req.body,
    verificationStatus: 'pending',
    createdBy: req.user._id,
  });
  await recordAudit({
    user: req.user,
    collegeId: college._id,
    action: 'college_created',
    entityType: 'college',
    entityId: college._id,
  });
  return sendSuccess(res, { statusCode: 201, message: 'College registered.', data: college });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  assertCollegeAccess(req.user, req.params.id);
  const college = await College.findById(req.params.id).lean();
  if (!college) throw ApiError.notFound('College not found.');
  return sendSuccess(res, { message: 'College retrieved.', data: college });
}));

router.patch(
  '/:id',
  requireRole(ROLES.PLATFORM_ADMIN, ROLES.COLLEGE_MANAGEMENT),
  validate(collegeUpdateSchema),
  asyncHandler(async (req, res) => {
    assertCollegeAccess(req.user, req.params.id);
    const college = await College.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!college) throw ApiError.notFound('College not found.');

    await recordAudit({
      user: req.user,
      collegeId: college._id,
      action: 'college_updated',
      entityType: 'college',
      entityId: college._id,
    });
    return sendSuccess(res, { message: 'College updated.', data: college });
  }),
);

router.patch(
  '/:id/approval',
  requireRole(ROLES.PLATFORM_ADMIN),
  validate(approvalSchema),
  asyncHandler(async (req, res) => {
    const college = await College.findByIdAndUpdate(
      req.params.id,
      { verificationStatus: req.body.verificationStatus, notes: req.body.notes },
      { new: true, runValidators: true },
    );
    if (!college) throw ApiError.notFound('College not found.');

    await recordAudit({
      user: req.user,
      collegeId: college._id,
      action: 'college_approval_updated',
      entityType: 'college',
      entityId: college._id,
      metadata: { status: req.body.verificationStatus },
    });
    return sendSuccess(res, {
      message: `College status updated to ${req.body.verificationStatus}.`,
      data: college,
    });
  }),
);

export default router;
