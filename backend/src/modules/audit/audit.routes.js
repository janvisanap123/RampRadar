import { Router } from 'express';
import { AuditLog } from '../../models/index.js';
import { requireAuth, requireRole } from '../../middleware/auth.middleware.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ROLES } from '../../utils/constants.js';

const router = Router();
router.use(requireAuth, requireRole(ROLES.PLATFORM_ADMIN, ROLES.COLLEGE_MANAGEMENT));

router.get('/', asyncHandler(async (req, res) => {
  const filter =
    req.user.role === ROLES.PLATFORM_ADMIN
      ? req.query.collegeId
        ? { collegeId: req.query.collegeId }
        : {}
      : { collegeId: req.user.collegeId };

  const logs = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(100).lean();
  return sendSuccess(res, { message: 'Audit logs retrieved.', data: logs });
}));

export default router;
