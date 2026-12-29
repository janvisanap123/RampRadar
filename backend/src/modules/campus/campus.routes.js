import { Router } from 'express';
import { z } from 'zod';
import { Building, CampusLocation, CampusPathway, College } from '../../models/index.js';
import {
  assertCollegeAccess,
  requireAuth,
  requireRole,
  resolveCollegeScope,
} from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { recordAudit } from '../../services/audit.service.js';
import { ApiError } from '../../utils/apiError.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  ACCESSIBILITY_STATUSES,
  LOCATION_TYPES,
  OBSTRUCTION_STATUSES,
  PATHWAY_TYPES,
  ROLES,
  SURFACE_CONDITIONS,
} from '../../utils/constants.js';

const buildingSchema = z.object({
  collegeId: z.string().optional(),
  name: z.string().trim().min(2).max(160),
  code: z.string().trim().min(1).max(30).toUpperCase(),
  coordinates: z
    .object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) })
    .optional(),
  floors: z.number().int().min(1).max(100).optional().default(1),
  hasElevator: z.boolean().optional().default(false),
  hasAccessibleEntrance: z.boolean().optional().default(false),
  hasAccessibleWashroom: z.boolean().optional().default(false),
  accessibilityNotes: z.string().trim().max(500).optional().default(''),
  isVerified: z.boolean().optional().default(false),
});

const locationSchema = z.object({
  collegeId: z.string().optional(),
  buildingId: z.string().nullable().optional(),
  name: z.string().trim().min(2).max(160),
  locationType: z.enum(LOCATION_TYPES),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  floor: z.number().int().optional().default(0),
  qrCheckpointCode: z.string().trim().max(80).nullable().optional(),
  accessibilityInfo: z
    .object({
      hasRamp: z.boolean().optional(),
      hasElevator: z.boolean().optional(),
      hasTactilePaving: z.boolean().optional(),
      isStepFree: z.boolean().optional(),
      notes: z.string().max(400).optional(),
    })
    .optional(),
  isVerified: z.boolean().optional().default(false),
});

const pathwaySchema = z.object({
  collegeId: z.string().optional(),
  startLocationId: z.string().min(1),
  endLocationId: z.string().min(1),
  bidirectional: z.boolean().optional().default(true),
  distanceMeters: z.number().positive(),
  pathwayType: z.enum(PATHWAY_TYPES),
  slopeInfo: z.string().trim().max(200).optional().default(''),
  surfaceCondition: z.enum(SURFACE_CONDITIONS).optional().default('smooth_paved'),
  widthMeters: z.number().min(0.3).max(50).optional().default(1.5),
  hasRamp: z.boolean().optional().default(false),
  hasElevator: z.boolean().optional().default(false),
  accessibilityStatus: z.enum(ACCESSIBILITY_STATUSES).optional().default('accessible'),
  obstructionStatus: z.enum(OBSTRUCTION_STATUSES).optional().default('clear'),
  notes: z.string().trim().max(500).optional().default(''),
  isVerified: z.boolean().optional().default(false),
});

const router = Router();
router.use(requireAuth);

// Full campus data bundle for map & management screens
router.get('/:collegeId', asyncHandler(async (req, res) => {
  const collegeId = resolveCollegeScope(req.user, req.params.collegeId);
  const [college, buildings, locations, pathways] = await Promise.all([
    College.findById(collegeId).lean(),
    Building.find({ collegeId }).sort({ name: 1 }).lean(),
    CampusLocation.find({ collegeId }).sort({ name: 1 }).lean(),
    CampusPathway.find({ collegeId }).lean(),
  ]);
  if (!college) throw ApiError.notFound('College not found.');

  return sendSuccess(res, {
    message: 'Campus map data retrieved.',
    data: { college, buildings, locations, pathways },
  });
}));

router.post(
  '/buildings',
  requireRole(ROLES.COLLEGE_MANAGEMENT, ROLES.PLATFORM_ADMIN),
  validate(buildingSchema),
  asyncHandler(async (req, res) => {
    const collegeId = resolveCollegeScope(req.user, req.body.collegeId);
    const building = await Building.create({
      ...req.body,
      collegeId,
      lastVerifiedAt: req.body.isVerified ? new Date() : null,
    });
    await recordAudit({
      user: req.user,
      collegeId,
      action: 'building_created',
      entityType: 'building',
      entityId: building._id,
    });
    return sendSuccess(res, { statusCode: 201, message: 'Building created.', data: building });
  }),
);

router.patch(
  '/buildings/:id',
  requireRole(ROLES.COLLEGE_MANAGEMENT, ROLES.PLATFORM_ADMIN),
  validate(buildingSchema.partial()),
  asyncHandler(async (req, res) => {
    const existing = await Building.findById(req.params.id);
    if (!existing) throw ApiError.notFound('Building not found.');
    assertCollegeAccess(req.user, existing.collegeId);

    Object.assign(existing, req.body);
    if (req.body.isVerified === true) existing.lastVerifiedAt = new Date();
    await existing.save();

    await recordAudit({
      user: req.user,
      collegeId: existing.collegeId,
      action: 'building_updated',
      entityType: 'building',
      entityId: existing._id,
    });
    return sendSuccess(res, { message: 'Building updated.', data: existing });
  }),
);

router.post(
  '/locations',
  requireRole(ROLES.COLLEGE_MANAGEMENT, ROLES.PLATFORM_ADMIN),
  validate(locationSchema),
  asyncHandler(async (req, res) => {
    const collegeId = resolveCollegeScope(req.user, req.body.collegeId);
    const location = await CampusLocation.create({
      ...req.body,
      collegeId,
      lastVerifiedAt: req.body.isVerified ? new Date() : null,
    });
    await recordAudit({
      user: req.user,
      collegeId,
      action: 'location_created',
      entityType: 'campus_location',
      entityId: location._id,
    });
    return sendSuccess(res, { statusCode: 201, message: 'Campus location created.', data: location });
  }),
);

router.post(
  '/pathways',
  requireRole(ROLES.COLLEGE_MANAGEMENT, ROLES.PLATFORM_ADMIN),
  validate(pathwaySchema),
  asyncHandler(async (req, res) => {
    const collegeId = resolveCollegeScope(req.user, req.body.collegeId);
    if (req.body.startLocationId === req.body.endLocationId) {
      throw ApiError.badRequest('Start and end locations must be different.');
    }
    const [startLoc, endLoc] = await Promise.all([
      CampusLocation.findById(req.body.startLocationId),
      CampusLocation.findById(req.body.endLocationId),
    ]);
    if (!startLoc || !endLoc) throw ApiError.notFound('Referenced campus locations not found.');
    assertCollegeAccess(req.user, startLoc.collegeId);
    assertCollegeAccess(req.user, endLoc.collegeId);

    const pathway = await CampusPathway.create({
      ...req.body,
      collegeId,
      lastVerifiedAt: req.body.isVerified ? new Date() : null,
    });

    await recordAudit({
      user: req.user,
      collegeId,
      action: 'pathway_created',
      entityType: 'campus_pathway',
      entityId: pathway._id,
    });
    return sendSuccess(res, { statusCode: 201, message: 'Campus pathway created.', data: pathway });
  }),
);

router.patch(
  '/pathways/:id',
  requireRole(ROLES.COLLEGE_MANAGEMENT, ROLES.PLATFORM_ADMIN),
  validate(pathwaySchema.partial()),
  asyncHandler(async (req, res) => {
    const pathway = await CampusPathway.findById(req.params.id);
    if (!pathway) throw ApiError.notFound('Pathway not found.');
    assertCollegeAccess(req.user, pathway.collegeId);

    Object.assign(pathway, req.body);
    if (req.body.isVerified === true) pathway.lastVerifiedAt = new Date();
    await pathway.save();

    await recordAudit({
      user: req.user,
      collegeId: pathway.collegeId,
      action: 'pathway_updated',
      entityType: 'campus_pathway',
      entityId: pathway._id,
      metadata: {
        accessibilityStatus: pathway.accessibilityStatus,
        obstructionStatus: pathway.obstructionStatus,
      },
    });
    return sendSuccess(res, { message: 'Campus pathway updated.', data: pathway });
  }),
);

export default router;
