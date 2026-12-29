import { Router } from 'express';
import mongoose from 'mongoose';
import { College, MaintenanceTask, Report, User } from '../../models/index.js';
import {
  requireAuth,
  requireRole,
  resolveCollegeScope,
} from '../../middleware/auth.middleware.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ROLES } from '../../utils/constants.js';

const router = Router();
router.use(requireAuth);

// Platform Admin global analytics (real MongoDB aggregations)
router.get('/platform', requireRole(ROLES.PLATFORM_ADMIN), asyncHandler(async (_req, res) => {
  const [
    totalColleges,
    totalStudents,
    totalReports,
    activeIssues,
    resolvedReports,
    collegeStats,
  ] = await Promise.all([
    College.countDocuments(),
    User.countDocuments({ role: ROLES.STUDENT }),
    Report.countDocuments(),
    Report.countDocuments({ verificationStatus: { $nin: ['resolved', 'rejected'] } }),
    Report.countDocuments({ verificationStatus: 'resolved' }),
    Report.aggregate([
      {
        $group: {
          _id: '$collegeId',
          totalReports: { $sum: 1 },
          resolved: { $sum: { $cond: [{ $eq: ['$verificationStatus', 'resolved'] }, 1, 0] } },
          critical: { $sum: { $cond: [{ $eq: ['$severity', 'critical'] }, 1, 0] } },
        },
      },
      {
        $lookup: {
          from: 'colleges',
          localField: '_id',
          foreignField: '_id',
          as: 'college',
        },
      },
      {
        $project: {
          collegeId: '$_id',
          collegeName: { $ifNull: [{ $arrayElemAt: ['$college.name', 0] }, 'Unknown'] },
          totalReports: 1,
          resolved: 1,
          critical: 1,
        },
      },
    ]),
  ]);

  return sendSuccess(res, {
    message: 'Platform analytics retrieved.',
    data: { totalColleges, totalStudents, totalReports, activeIssues, resolvedReports, collegeStats },
  });
}));

// College Management analytics
router.get(
  '/college',
  requireRole(ROLES.COLLEGE_MANAGEMENT, ROLES.PLATFORM_ADMIN),
  asyncHandler(async (req, res) => {
    const collegeIdStr = resolveCollegeScope(req.user, req.query.collegeId);
    const collegeObjId = new mongoose.Types.ObjectId(collegeIdStr);

    const [
      totalReports,
      pendingVerification,
      criticalIssues,
      assignedTasks,
      resolvedIssues,
      byCategory,
      byBuilding,
    ] = await Promise.all([
      Report.countDocuments({ collegeId: collegeObjId }),
      Report.countDocuments({
        collegeId: collegeObjId,
        verificationStatus: { $in: ['submitted', 'ai_analysis_completed', 'awaiting_verification'] },
      }),
      Report.countDocuments({
        collegeId: collegeObjId,
        severity: 'critical',
        verificationStatus: { $nin: ['resolved', 'rejected'] },
      }),
      MaintenanceTask.countDocuments({
        collegeId: collegeObjId,
        currentStatus: { $in: ['assigned', 'in_progress', 'reopened'] },
      }),
      Report.countDocuments({ collegeId: collegeObjId, verificationStatus: 'resolved' }),
      Report.aggregate([
        { $match: { collegeId: collegeObjId } },
        { $group: { _id: '$issueCategory', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Report.aggregate([
        { $match: { collegeId: collegeObjId, buildingId: { $ne: null } } },
        { $group: { _id: '$buildingId', count: { $sum: 1 } } },
        {
          $lookup: {
            from: 'buildings',
            localField: '_id',
            foreignField: '_id',
            as: 'building',
          },
        },
        {
          $project: {
            buildingId: '$_id',
            buildingName: { $ifNull: [{ $arrayElemAt: ['$building.name', 0] }, 'Unlinked'] },
            count: 1,
          },
        },
        { $sort: { count: -1 } },
      ]),
    ]);

    return sendSuccess(res, {
      message: 'College analytics retrieved.',
      data: {
        totalReports,
        pendingVerification,
        criticalIssues,
        assignedTasks,
        resolvedIssues,
        byCategory,
        byBuilding,
      },
    });
  }),
);

// Student / Reporter personal summary stats
router.get('/reports', asyncHandler(async (req, res) => {
  const match =
    req.user.role === ROLES.STUDENT
      ? { reporterId: req.user._id, collegeId: req.user.collegeId }
      : req.user.role === ROLES.PLATFORM_ADMIN
        ? {}
        : { collegeId: req.user.collegeId };

  const [total, pending, resolved] = await Promise.all([
    Report.countDocuments(match),
    Report.countDocuments({ ...match, verificationStatus: { $nin: ['resolved', 'rejected'] } }),
    Report.countDocuments({ ...match, verificationStatus: 'resolved' }),
  ]);

  return sendSuccess(res, {
    message: 'Report summary analytics retrieved.',
    data: { totalReports: total, pendingReports: pending, resolvedReports: resolved },
  });
}));

// Maintenance dashboard summary stats
router.get(
  '/maintenance',
  requireRole(ROLES.MAINTENANCE_STAFF, ROLES.COLLEGE_MANAGEMENT, ROLES.PLATFORM_ADMIN),
  asyncHandler(async (req, res) => {
    const match =
      req.user.role === ROLES.MAINTENANCE_STAFF
        ? { assignedStaffId: req.user._id, collegeId: req.user.collegeId }
        : req.user.role === ROLES.PLATFORM_ADMIN
          ? {}
          : { collegeId: req.user.collegeId };

    const now = new Date();
    const [assigned, inProgress, awaitingVerification, completed, overdue] = await Promise.all([
      MaintenanceTask.countDocuments({ ...match, currentStatus: 'assigned' }),
      MaintenanceTask.countDocuments({ ...match, currentStatus: 'in_progress' }),
      MaintenanceTask.countDocuments({ ...match, currentStatus: 'awaiting_verification' }),
      MaintenanceTask.countDocuments({ ...match, currentStatus: 'completed' }),
      MaintenanceTask.countDocuments({
        ...match,
        currentStatus: { $nin: ['completed'] },
        dueDate: { $lt: now },
      }),
    ]);

    return sendSuccess(res, {
      message: 'Maintenance analytics retrieved.',
      data: { assigned, inProgress, awaitingVerification, completed, overdue },
    });
  }),
);

export default router;
