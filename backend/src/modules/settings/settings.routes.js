import { Router } from 'express';
import { z } from 'zod';
import { SystemSetting } from '../../models/index.js';
import { requireAuth, requireRole } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { recordAudit } from '../../services/audit.service.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ROLES } from '../../utils/constants.js';

const settingSchema = z.object({
  key: z.string().trim().min(2).max(80),
  value: z.any(),
  description: z.string().trim().max(300).optional().default(''),
});

const router = Router();
router.use(requireAuth, requireRole(ROLES.PLATFORM_ADMIN));

router.get('/', asyncHandler(async (_req, res) => {
  const settings = await SystemSetting.find().sort({ key: 1 }).lean();
  return sendSuccess(res, { message: 'System settings retrieved.', data: settings });
}));

router.put('/', validate(settingSchema), asyncHandler(async (req, res) => {
  const setting = await SystemSetting.findOneAndUpdate(
    { key: req.body.key },
    {
      value: req.body.value,
      description: req.body.description,
      updatedBy: req.user._id,
    },
    { upsert: true, new: true, runValidators: true },
  );

  await recordAudit({
    user: req.user,
    action: 'system_setting_updated',
    entityType: 'system_setting',
    entityId: setting.key,
  });

  return sendSuccess(res, { message: 'System setting saved.', data: setting });
}));

export default router;
