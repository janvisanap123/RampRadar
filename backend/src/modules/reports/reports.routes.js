import { Router } from 'express';
import { z } from 'zod';
import {
  AIAnalysis,
  CampusPathway,
  College,
  MaintenanceTask,
  Report,
} from '../../models/index.js';
import {
  assertCollegeAccess,
  requireAuth,
  requireRole,
} from '../../middleware/auth.middleware.js';
import { imageUpload } from '../../middleware/upload.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { recordAudit } from '../../services/audit.service.js';
import {
  checkCampusBoundary,
  extractExifGps,
  isValidCoordinatePair,
} from '../../services/geolocation.service.js';
import { createNotification } from '../../services/notification.service.js';
import { saveValidatedImage } from '../../services/storage.service.js';
import { ApiError } from '../../utils/apiError.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  ISSUE_CATEGORIES,
  ROLES,
  SEVERITY_LEVELS,
  VERIFICATION_STATUSES,
} from '../../utils/constants.js';

const updateReportSchema = z.object({
  title: z.string().trim().min(2).max(180).optional(),
  description: z.string().trim().min(5).max(2000).optional(),
  locationText: z.string().trim().max(300).optional(),
  issueCategory: z.enum(ISSUE_CATEGORIES).optional(),
  severity: z.enum(SEVERITY_LEVELS).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  manualOverride: z.boolean().optional(),
});

const statusUpdateSchema = z.object({
  verificationStatus: z.enum(VERIFICATION_STATUSES),
  severity: z.enum(SEVERITY_LEVELS).optional(),
  issueCategory: z.enum(ISSUE_CATEGORIES).optional(),
  pathwayId: z.string().nullable().optional(),
  blocksPathway: z.boolean().optional(),
  managementNotes: z.string().trim().max(1000).optional().default(''),
  rejectionReason: z.string().trim().max(600).optional().default(''),
});

const ALLOWED_MANAGEMENT_TRANSITIONS = {
  submitted: ['awaiting_verification', 'verified', 'rejected'],
  ai_analysis_pending: ['awaiting_verification', 'verified', 'rejected'],
  ai_analysis_completed: ['awaiting_verification', 'verified', 'rejected'],
  awaiting_verification: ['verified', 'rejected', 'resolved'],
  verified: ['maintenance_assigned', 'in_progress', 'resolved', 'rejected'],
  maintenance_assigned: ['in_progress', 'resolved', 'rejected'],
  in_progress: ['resolved', 'verified'],
  resolved: ['verified'], // allow reopening if barrier recurs
  rejected: ['awaiting_verification', 'verified'],
};

const router = Router();
router.use(requireAuth);

// Submit a new accessibility report (supports multipart photo upload + GPS + optional EXIF)
router.post(
  '/',
  requireRole(ROLES.STUDENT, ROLES.COLLEGE_MANAGEMENT, ROLES.PLATFORM_ADMIN),
  imageUpload.single('image'),
  asyncHandler(async (req, res) => {
    const collegeId =
      req.user.role === ROLES.PLATFORM_ADMIN
        ? req.body.collegeId
        : req.user.collegeId;

    if (!collegeId) {
      throw ApiError.badRequest('collegeId is required to submit a report.');
    }
    const college = await College.findById(collegeId);
    if (!college) throw ApiError.notFound('College not found.');

    const title = String(req.body.title || '').trim();
    const description = String(req.body.description || '').trim();
    if (title.length < 3 || description.length < 5) {
      throw ApiError.badRequest(
        'Please provide a title (min 3 chars) and description (min 5 chars).',
      );
    }

    const issueCategory = ISSUE_CATEGORIES.includes(req.body.issueCategory)
      ? req.body.issueCategory
      : 'other';
    const severity = SEVERITY_LEVELS.includes(req.body.severity)
      ? req.body.severity
      : 'medium';

    // Validate optional coordinates (never fabricate coords!)
    const rawLat = req.body.latitude !== undefined && req.body.latitude !== '' ? Number(req.body.latitude) : null;
    const rawLng = req.body.longitude !== undefined && req.body.longitude !== '' ? Number(req.body.longitude) : null;
    const hasCoords = rawLat !== null || rawLng !== null;
    if (hasCoords && !isValidCoordinatePair(rawLat, rawLng)) {
      throw ApiError.badRequest(
        'Invalid GPS coordinates. Latitude must be -90..90 and longitude -180..180.',
        undefined,
        'INVALID_COORDINATES',
      );
    }

    const locationAccuracy =
      req.body.locationAccuracy !== undefined && req.body.locationAccuracy !== ''
        ? Number(req.body.locationAccuracy)
        : null;
    if (locationAccuracy !== null && (!Number.isFinite(locationAccuracy) || locationAccuracy < 0)) {
      throw ApiError.badRequest('locationAccuracy must be a non-negative number.');
    }

    let imageUrl = null;
    let imageMetadata = {};
    let exifLocation = { latitude: null, longitude: null };

    if (req.file) {
      imageMetadata = await saveValidatedImage(req.file);
      imageUrl = imageMetadata.url;
      const exif = await extractExifGps(req.file.buffer);
      if (exif) exifLocation = exif;
    }

    const finalLat = hasCoords ? rawLat : null;
    const finalLng = hasCoords ? rawLng : null;
    const locationSource = hasCoords
      ? ['gps', 'exif', 'manual'].includes(req.body.locationSource)
        ? req.body.locationSource
        : 'gps'
      : 'none';

    const withinCampusBoundary =
      finalLat !== null && finalLng !== null
        ? checkCampusBoundary(college.boundary, finalLat, finalLng)
        : null;

    const report = await Report.create({
      reporterId: req.user._id,
      collegeId: college._id,
      buildingId: req.body.buildingId || null,
      locationId: req.body.locationId || null,
      pathwayId: req.body.pathwayId || null,
      title,
      locationText: String(req.body.locationText || '').trim(),
      description,
      issueCategory,
      severity,
      imageUrl,
      imageMetadata,
      latitude: finalLat,
      longitude: finalLng,
      locationAccuracy,
      locationCapturedAt: req.body.locationCapturedAt ? new Date(req.body.locationCapturedAt) : hasCoords ? new Date() : null,
      locationSource,
      exifLocation,
      manualOverride: req.body.manualOverride === 'true' || req.body.manualOverride === true,
      withinCampusBoundary,
      verificationStatus: 'submitted',
      isVerifiedFact: false,
      statusHistory: [
        {
          previousStatus: null,
          newStatus: 'submitted',
          changedBy: req.user._id,
          changedByRole: req.user.role,
          note: 'Report submitted by reporter.',
        },
      ],
    });

    await recordAudit({
      user: req.user,
      collegeId: college._id,
      action: 'report_submitted',
      entityType: 'report',
      entityId: report._id,
      metadata: { issueCategory, severity, hasImage: Boolean(imageUrl), locationSource },
    });

    await createNotification({
      userId: req.user._id,
      collegeId: college._id,
      notificationType: 'report_submitted',
      title: 'Report Submitted',
      message: `Your accessibility report "${report.title}" was submitted successfully.`,
      relatedReportId: report._id,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Accessibility report submitted successfully.',
      data: report,
    });
  }),
);

// List reports scoped strictly by role & college
router.get('/', asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === ROLES.PLATFORM_ADMIN) {
    if (req.query.collegeId) filter.collegeId = req.query.collegeId;
  } else if (req.user.role === ROLES.COLLEGE_MANAGEMENT) {
    filter.collegeId = req.user.collegeId;
  } else if (req.user.role === ROLES.STUDENT) {
    filter.collegeId = req.user.collegeId;
    if (req.query.scope === 'public_verified') {
      filter.isVerifiedFact = true;
    } else {
      filter.reporterId = req.user._id;
    }
  } else if (req.user.role === ROLES.MAINTENANCE_STAFF) {
    const tasks = await MaintenanceTask.find({
      collegeId: req.user.collegeId,
      assignedStaffId: req.user._id,
    }).select('reportId');
    filter._id = { $in: tasks.map((t) => t.reportId) };
    filter.collegeId = req.user.collegeId;
  }

  if (req.query.verificationStatus && VERIFICATION_STATUSES.includes(req.query.verificationStatus)) {
    filter.verificationStatus = req.query.verificationStatus;
  }
  if (req.query.issueCategory && ISSUE_CATEGORIES.includes(req.query.issueCategory)) {
    filter.issueCategory = req.query.issueCategory;
  }
  if (req.query.severity && SEVERITY_LEVELS.includes(req.query.severity)) {
    filter.severity = req.query.severity;
  }

  const reports = await Report.find(filter)
    .populate('latestAiAnalysisId')
    .sort({ createdAt: -1 })
    .lean();

  // Privacy: hide reporter emails on public_verified views for other students
  const sanitized = reports.map((r) => {
    if (
      req.user.role === ROLES.STUDENT &&
      String(r.reporterId) !== String(req.user._id)
    ) {
      return {
        ...r,
        reporterId: undefined,
        latitude: r.isVerifiedFact ? r.latitude : null,
        longitude: r.isVerifiedFact ? r.longitude : null,
        locationAccuracy: undefined,
        exifLocation: undefined,
      };
    }
    return r;
  });

  return sendSuccess(res, { message: 'Reports retrieved.', data: sanitized });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id).populate('latestAiAnalysisId').lean();
  if (!report) throw ApiError.notFound('Report not found.');
  assertCollegeAccess(req.user, report.collegeId);

  if (
    req.user.role === ROLES.STUDENT &&
    String(report.reporterId) !== String(req.user._id) &&
    !report.isVerifiedFact
  ) {
    throw ApiError.forbidden('You can only view your own unverified reports.');
  }

  if (req.user.role === ROLES.MAINTENANCE_STAFF) {
    const assigned = await MaintenanceTask.exists({
      reportId: report._id,
      assignedStaffId: req.user._id,
    });
    if (!assigned) {
      throw ApiError.forbidden('You may only view reports linked to your assigned tasks.');
    }
  }

  const aiHistory = await AIAnalysis.find({ reportId: report._id }).sort({ createdAt: -1 }).lean();

  return sendSuccess(res, {
    message: 'Report details retrieved.',
    data: { ...report, aiAnalyses: aiHistory },
  });
}));

// Student edits own unverified report before review
router.patch(
  '/:id',
  requireRole(ROLES.STUDENT, ROLES.COLLEGE_MANAGEMENT, ROLES.PLATFORM_ADMIN),
  validate(updateReportSchema),
  asyncHandler(async (req, res) => {
    const report = await Report.findById(req.params.id);
    if (!report) throw ApiError.notFound('Report not found.');
    assertCollegeAccess(req.user, report.collegeId);

    if (req.user.role === ROLES.STUDENT) {
      if (String(report.reporterId) !== String(req.user._id)) {
        throw ApiError.forbidden('You cannot modify another student\'s report.');
      }
      if (report.isVerifiedFact || ['resolved', 'rejected'].includes(report.verificationStatus)) {
        throw ApiError.badRequest('Verified or closed reports can no longer be edited by the reporter.');
      }
    }

    Object.assign(report, req.body);
    await report.save();

    await recordAudit({
      user: req.user,
      collegeId: report.collegeId,
      action: 'report_updated',
      entityType: 'report',
      entityId: report._id,
    });

    return sendSuccess(res, { message: 'Report updated.', data: report });
  }),
);

// Management verifies, rejects, or resolves a report & updates linked campus pathway status
router.patch(
  '/:id/status',
  requireRole(ROLES.COLLEGE_MANAGEMENT, ROLES.PLATFORM_ADMIN),
  validate(statusUpdateSchema),
  asyncHandler(async (req, res) => {
    const report = await Report.findById(req.params.id);
    if (!report) throw ApiError.notFound('Report not found.');
    assertCollegeAccess(req.user, report.collegeId);

    const prevStatus = report.verificationStatus;
    const nextStatus = req.body.verificationStatus;
    const allowedNext = ALLOWED_MANAGEMENT_TRANSITIONS[prevStatus] || [];

    if (prevStatus !== nextStatus && !allowedNext.includes(nextStatus)) {
      throw ApiError.badRequest(
        `Invalid status transition from "${prevStatus}" to "${nextStatus}".`,
        undefined,
        'INVALID_STATUS_TRANSITION',
      );
    }

    if (nextStatus === 'rejected' && !req.body.rejectionReason) {
      throw ApiError.badRequest('Please provide a rejectionReason when rejecting a report.');
    }

    report.verificationStatus = nextStatus;
    if (req.body.severity) report.severity = req.body.severity;
    if (req.body.issueCategory) report.issueCategory = req.body.issueCategory;
    if (req.body.pathwayId !== undefined) report.pathwayId = req.body.pathwayId;
    if (req.body.blocksPathway !== undefined) report.blocksPathway = req.body.blocksPathway;
    if (req.body.managementNotes) report.managementNotes = req.body.managementNotes;
    if (req.body.rejectionReason) report.rejectionReason = req.body.rejectionReason;

    if (nextStatus === 'verified') {
      report.isVerifiedFact = true;
      report.verifiedBy = req.user._id;
      report.verifiedAt = new Date();
      if (report.blocksPathway && report.pathwayId) {
        await CampusPathway.findOneAndUpdate(
          { _id: report.pathwayId, collegeId: report.collegeId },
          { obstructionStatus: 'blocked', activeBlockingReportId: report._id },
        );
      }
      await createNotification({
        userId: report.reporterId,
        collegeId: report.collegeId,
        notificationType: 'report_verified',
        title: 'Report Verified',
        message: `College management verified "${report.title}".`,
        relatedReportId: report._id,
      });
    } else if (nextStatus === 'rejected') {
      report.isVerifiedFact = false;
      await createNotification({
        userId: report.reporterId,
        collegeId: report.collegeId,
        notificationType: 'report_rejected',
        title: 'Report Closed / Rejected',
        message: `Your report "${report.title}" was marked rejected: ${req.body.rejectionReason}`,
        relatedReportId: report._id,
      });
    } else if (nextStatus === 'resolved') {
      report.resolvedAt = new Date();
      report.maintenanceStatus = 'completed';
      if (report.pathwayId) {
        await CampusPathway.findOneAndUpdate(
          { _id: report.pathwayId, collegeId: report.collegeId, activeBlockingReportId: report._id },
          { obstructionStatus: 'clear', activeBlockingReportId: null },
        );
      }
      await createNotification({
        userId: report.reporterId,
        collegeId: report.collegeId,
        notificationType: 'report_resolved',
        title: 'Accessibility Barrier Resolved',
        message: `Management confirmed that "${report.title}" is now resolved.`,
        relatedReportId: report._id,
      });
    }

    report.statusHistory.push({
      previousStatus: prevStatus,
      newStatus: nextStatus,
      changedBy: req.user._id,
      changedByRole: req.user.role,
      note: req.body.managementNotes || req.body.rejectionReason || `Status updated to ${nextStatus}.`,
    });
    await report.save();

    await recordAudit({
      user: req.user,
      collegeId: report.collegeId,
      action: `report_${nextStatus}`,
      entityType: 'report',
      entityId: report._id,
      metadata: { previousStatus: prevStatus, newStatus: nextStatus, blocksPathway: report.blocksPathway },
    });

    return sendSuccess(res, { message: `Report status updated to ${nextStatus}.`, data: report });
  }),
);

export default router;
