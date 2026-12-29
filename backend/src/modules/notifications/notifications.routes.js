import { Router } from 'express';
import { Notification } from '../../models/index.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { ApiError } from '../../utils/apiError.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

const router = Router();
router.use(requireAuth);

router.get('/', asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  const unreadCount = notifications.filter((n) => !n.readStatus).length;

  return sendSuccess(res, {
    message: 'Notifications retrieved.',
    data: { notifications, unreadCount },
  });
}));

router.patch('/:id/read', asyncHandler(async (req, res) => {
  const notification = await Notification.findById(req.params.id);
  if (!notification) throw ApiError.notFound('Notification not found.');
  if (String(notification.userId) !== String(req.user._id)) {
    throw ApiError.forbidden('You can only mark your own notifications as read.');
  }
  notification.readStatus = true;
  notification.readAt = new Date();
  await notification.save();

  return sendSuccess(res, { message: 'Notification marked as read.', data: notification });
}));

export default router;
