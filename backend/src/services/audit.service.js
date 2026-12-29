import { AuditLog } from '../models/index.js';
import { logger } from '../utils/safeLogger.js';

/**
 * Append-only audit logger. Failures are logged safely without breaking main request flow.
 */
export async function recordAudit({
  user = null,
  collegeId = null,
  action,
  entityType,
  entityId = null,
  metadata = {},
}) {
  try {
    await AuditLog.create({
      userId: user?._id || null,
      actorRole: user?.role || 'system',
      collegeId: collegeId || user?.collegeId || null,
      action,
      entityType,
      entityId: entityId ? String(entityId) : null,
      metadata,
    });
  } catch (err) {
    logger.warn('Failed to write audit log entry', { action, entityType, error: err.message });
  }
}
