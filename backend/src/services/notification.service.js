import { Notification } from '../models/index.js';
import { logger } from '../utils/safeLogger.js';

/**
 * Persists an in-app notification for the target user.
 */
export async function createNotification({
  userId,
  collegeId = null,
  notificationType,
  title,
  message,
  relatedReportId = null,
}) {
  if (!userId) return null;
  try {
    return await Notification.create({
      userId,
      collegeId,
      notificationType,
      title,
      message,
      relatedReportId,
    });
  } catch (err) {
    logger.warn('Failed to create notification', { notificationType, error: err.message });
    return null;
  }
}
