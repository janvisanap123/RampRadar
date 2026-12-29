import { Router } from 'express';
import { z } from 'zod';
import {
  CampusPathway,
  MaintenanceTask,
  Report,
  User,
} from '../../models/index.js';
import {
  assertCollegeAccess,
  requireAuth,
  requireRole,
} from '../../middleware/auth.middleware.js';
import { imageUpload } from '../../middleware/upload.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { recordAudit } from '../../services/audit.service.js';
import { createNotification } from '../../services/notification.service.js';
import { saveValidatedImage } from '../../services/storage.service.js';
import { ApiError } from '../../utils/apiError.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ROLES, SEVERITY_LEVELS } from '../../utils/constants.js';

const createTaskSchema = z.object({
  reportId: z.string().min(1),
  assignedStaffId: z.string().min(1),
  priority: z.enum(SEVERITY_LEVELS).optional(),
  taskDescription: z.string().trim().min(5).max(1500),
  dueDate: z.string().datetime().optional().nullable(),
});

const updateTaskSchema = z.object({
  currentStatus: z
    .enum(['in_progress', 'blocked_needs_parts', 'awaiting_verification', 'completed', 'reopened'])
    .optional(),
  repairNote: z.string().trim().min(2).max(1000).optional(),
  approvalDecision: z.enum(['approve', 'reopen']).optional(),
});

const router = Router();
router.use(requireAuth);

// Assign a maintenance task (College Management / Platform Admin ONLY)
router.post(
  '/tasks',
  requireRole(ROLES.COLLEGE_MANAGEMENT, ROLES.PLATFORM_ADMIN),
  validate(createTaskSchema),
  asyncHandler(async (req, res) => {
    const report = await Report.findById(req.body.reportId);
    if (!report) throw ApiError.notFound('Referenced report not found.');
    assertCollegeAccess(req.user, report.collegeId);

    if (!report.isVerifiedFact) {
      throw ApiError.badRequest(
        'Only verified accessibility reports can be assigned for maintenance.',
      );
    }

    const staff = await User.findById(req.body.assignedStaffId);
    if (!staff || staff.role !== ROLES.MAINTENANCE_STAFF) {
      throw ApiError.badRequest('Target assignee must be an active maintenance_staff account.');
    }
    assertCollegeAccess(staff, report.collegeId);

    const task = await MaintenanceTask.create({
      reportId: report._id,
      collegeId: report.collegeId,
      assignedBy: req.user._id,
      assignedStaffId: staff._id,
      priority: req.body.priority || report.severity,
      taskDescription: req.body.taskDescription,
      currentStatus: 'assigned',
      dueDate: req.body.dueDate ? new Date(req.body.dueDate) : null,
    });

    const prevStatus = report.verificationStatus;
    report.verificationStatus = 'maintenance_assigned';
    report.maintenanceStatus = 'assigned';
    report.statusHistory.push({
      previousStatus: prevStatus,
      newStatus: 'maintenance_assigned',
      changedBy: req.user._id,
      changedByRole: req.user.role,
      note: `Assigned to maintenance staff (${staff.fullName}).`,
    });
    await report.save();

    await recordAudit({
      user: req.user,
      collegeId: report.collegeId,
      action: 'maintenance_task_assigned',
      entityType: 'maintenance_task',
      entityId: task._id,
      metadata: { reportId: String(report._id), assignedStaffId: String(staff._id) },
    });

    await createNotification({
      userId: staff._id,
      collegeId: report.collegeId,
      notificationType: 'maintenance_assigned',
      title: 'New Maintenance Task Assigned',
      message: `You were assigned "${report.title}" (${task.priority} priority).`,
      relatedReportId: report._id,
    });

    await createNotification({
      userId: report.reporterId,
      collegeId: report.collegeId,
      notificationType: 'maintenance_progress',
      title: 'Maintenance Assigned',
      message: `A maintenance team member has been assigned to "${report.title}".`,
      relatedReportId: report._id,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Maintenance task assigned.',
      data: task,
    });
  }),
);

// List tasks strictly scoped by role
router.get(
  '/tasks',
  requireRole(ROLES.COLLEGE_MANAGEMENT, ROLES.MAINTENANCE_STAFF, ROLES.PLATFORM_ADMIN),
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.user.role === ROLES.PLATFORM_ADMIN) {
      if (req.query.collegeId) filter.collegeId = req.query.collegeId;
    } else if (req.user.role === ROLES.COLLEGE_MANAGEMENT) {
      filter.collegeId = req.user.collegeId;
    } else {
      filter.collegeId = req.user.collegeId;
      filter.assignedStaffId = req.user._id;
    }
    if (req.query.currentStatus) filter.currentStatus = req.query.currentStatus;

    const tasks = await MaintenanceTask.find(filter)
      .populate('reportId', 'title locationText imageUrl issueCategory severity latitude longitude verificationStatus')
      .populate('assignedStaffId', 'fullName department')
      .sort({ createdAt: -1 })
      .lean();

    return sendSuccess(res, { message: 'Maintenance tasks retrieved.', data: tasks });
  }),
);

router.get(
  '/tasks/:id',
  requireRole(ROLES.COLLEGE_MANAGEMENT, ROLES.MAINTENANCE_STAFF, ROLES.PLATFORM_ADMIN),
  asyncHandler(async (req, res) => {
    const task = await MaintenanceTask.findById(req.params.id)
      .populate('reportId')
      .populate('assignedStaffId', 'fullName email department')
      .lean();
    if (!task) throw ApiError.notFound('Maintenance task not found.');
    assertCollegeAccess(req.user, task.collegeId);

    if (
      req.user.role === ROLES.MAINTENANCE_STAFF &&
      String(task.assignedStaffId?._id || task.assignedStaffId) !== String(req.user._id)
    ) {
      throw ApiError.forbidden('You can only view maintenance tasks assigned to you.');
    }

    return sendSuccess(res, { message: 'Maintenance task retrieved.', data: task });
  }),
);

// Update task progress, add repair note, or (for Management) approve/reopen completion
router.patch(
  '/tasks/:id',
  requireRole(ROLES.COLLEGE_MANAGEMENT, ROLES.MAINTENANCE_STAFF, ROLES.PLATFORM_ADMIN),
  validate(updateTaskSchema),
  asyncHandler(async (req, res) => {
    const task = await MaintenanceTask.findById(req.params.id);
    if (!task) throw ApiError.notFound('Maintenance task not found.');
    assertCollegeAccess(req.user, task.collegeId);

    const isStaff = req.user.role === ROLES.MAINTENANCE_STAFF;
    if (isStaff && String(task.assignedStaffId) !== String(req.user._id)) {
      throw ApiError.forbidden('You cannot update another staff member\'s task.');
    }

    const report = await Report.findById(task.reportId);

    if (req.body.repairNote) {
      task.repairNotes.push({
        authorId: req.user._id,
        authorRole: req.user.role,
        note: req.body.repairNote,
      });
    }

    // Maintenance Staff cannot silently self-approve completion -> must enter awaiting_verification
    if (isStaff) {
      if (req.body.currentStatus === 'completed' || req.body.approvalDecision) {
        throw ApiError.forbidden(
          'Maintenance staff must submit work as "awaiting_verification" for college management approval.',
        );
      }
      if (req.body.currentStatus) {
        task.currentStatus = req.body.currentStatus;
        if (report) {
          report.maintenanceStatus = req.body.currentStatus;
          if (req.body.currentStatus === 'in_progress') {
            report.verificationStatus = 'in_progress';
          }
        }
        if (req.body.currentStatus === 'awaiting_verification') {
          task.completionSubmittedAt = new Date();
          if (report) {
            await createNotification({
              userId: task.assignedBy,
              collegeId: task.collegeId,
              notificationType: 'maintenance_awaiting_verification',
              title: 'Repair Ready for Verification',
              message: `Staff submitted completion proof for "${report.title}".`,
              relatedReportId: report._id,
            });
          }
        }
      }
    } else {
      // College Management / Platform Admin approval flow
      if (req.body.approvalDecision === 'approve' || req.body.currentStatus === 'completed') {
        task.currentStatus = 'completed';
        task.completionDate = new Date();
        task.approvedBy = req.user._id;
        if (report) {
          const prev = report.verificationStatus;
          report.verificationStatus = 'resolved';
          report.maintenanceStatus = 'completed';
          report.resolvedAt = new Date();
          report.statusHistory.push({
            previousStatus: prev,
            newStatus: 'resolved',
            changedBy: req.user._id,
            changedByRole: req.user.role,
            note: req.body.repairNote || 'Repair verified and approved by college management.',
          });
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
            title: 'Issue Resolved & Verified',
            message: `Your reported barrier "${report.title}" has been repaired and verified.`,
            relatedReportId: report._id,
          });
        }
      } else if (req.body.approvalDecision === 'reopen' || req.body.currentStatus === 'reopened') {
        task.currentStatus = 'reopened';
        if (report) report.maintenanceStatus = 'reopened';
      } else if (req.body.currentStatus) {
        task.currentStatus = req.body.currentStatus;
      }
    }

    await task.save();
    if (report) await report.save();

    await recordAudit({
      user: req.user,
      collegeId: task.collegeId,
      action: 'maintenance_task_updated',
      entityType: 'maintenance_task',
      entityId: task._id,
      metadata: { currentStatus: task.currentStatus, approvalDecision: req.body.approvalDecision || null },
    });

    return sendSuccess(res, { message: 'Maintenance task updated.', data: task });
  }),
);

// Upload before / after completion evidence photographs
router.post(
  '/tasks/:id/evidence',
  requireRole(ROLES.MAINTENANCE_STAFF, ROLES.COLLEGE_MANAGEMENT, ROLES.PLATFORM_ADMIN),
  imageUpload.single('image'),
  asyncHandler(async (req, res) => {
    const task = await MaintenanceTask.findById(req.params.id);
    if (!task) throw ApiError.notFound('Maintenance task not found.');
    assertCollegeAccess(req.user, task.collegeId);

    if (
      req.user.role === ROLES.MAINTENANCE_STAFF &&
      String(task.assignedStaffId) !== String(req.user._id)
    ) {
      throw ApiError.forbidden('You can only upload evidence for your own assigned tasks.');
    }
    if (!req.file) {
      throw ApiError.badRequest('Evidence photograph is required.');
    }

    const kind = req.body.kind === 'before' ? 'before' : 'after';
    const saved = await saveValidatedImage(req.file);
    const entry = {
      url: saved.url,
      storageKey: saved.storageKey,
      mimeType: saved.mimeType,
      sizeBytes: saved.sizeBytes,
      uploadedBy: req.user._id,
      uploadedAt: saved.uploadedAt,
    };

    if (kind === 'before') task.beforeImages.push(entry);
    else task.afterImages.push(entry);
    await task.save();

    await recordAudit({
      user: req.user,
      collegeId: task.collegeId,
      action: `maintenance_${kind}_evidence_uploaded`,
      entityType: 'maintenance_task',
      entityId: task._id,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: `${kind === 'before' ? 'Before' : 'After'} evidence photo uploaded.`,
      data: task,
    });
  }),
);

export default router;
