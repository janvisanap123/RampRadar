import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth, requireRole } from '../../middleware/auth.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ROLES } from '../../utils/constants.js';
import { analyzeReport, getReportAnalysis } from './ai.controller.js';

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many AI analysis requests. Please wait a few minutes before retrying.',
    },
  },
});

const router = Router();

router.use(requireAuth);

router.post(
  '/analyze/:reportId',
  aiLimiter,
  requireRole(ROLES.STUDENT, ROLES.COLLEGE_MANAGEMENT, ROLES.PLATFORM_ADMIN),
  asyncHandler(analyzeReport),
);

router.get(
  '/analysis/:reportId',
  requireRole(
    ROLES.STUDENT,
    ROLES.COLLEGE_MANAGEMENT,
    ROLES.MAINTENANCE_STAFF,
    ROLES.PLATFORM_ADMIN,
  ),
  asyncHandler(getReportAnalysis),
);

export default router;
