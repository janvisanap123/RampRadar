import { User } from '../models/index.js';
import { ApiError } from '../utils/apiError.js';
import { ROLES } from '../utils/constants.js';
import { verifyAccessToken, decryptCookieValue } from '../utils/security.js';

/**
 * Verifies the Bearer JWT (or access cookie), loads the live user record,
 * and rejects inactive/suspended accounts.
 */
export async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    let token = null;

    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else if (req.cookies?.rr_access_token) {
      try {
        token = decryptCookieValue(req.cookies.rr_access_token);
      } catch {
        return next(
          ApiError.unauthorized('Encrypted session cookie is invalid or tampered.', 'TOKEN_INVALID'),
        );
      }
    }

    if (!token) {
      return next(ApiError.unauthorized('Authentication token is missing.', 'TOKEN_MISSING'));
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      const code = err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'TOKEN_INVALID';
      return next(ApiError.unauthorized('Your session is invalid or has expired.', code));
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      return next(ApiError.unauthorized('Account no longer exists.', 'ACCOUNT_NOT_FOUND'));
    }
    if (user.accountStatus !== 'active') {
      return next(ApiError.forbidden(`Account is ${user.accountStatus}.`, 'ACCOUNT_INACTIVE'));
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Enforces Role-Based Access Control (RBAC) on the backend.
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized());
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        ApiError.forbidden('You do not have permission for this resource.', 'ROLE_FORBIDDEN'),
      );
    }
    return next();
  };
}

/**
 * Multi-college tenant isolation helper.
 * Platform Admin may access any college; all other roles are strictly scoped
 * to their own `req.user.collegeId`.
 */
export function assertCollegeAccess(user, targetCollegeId) {
  if (!user) throw ApiError.unauthorized();
  if (user.role === ROLES.PLATFORM_ADMIN) return true;
  if (!user.collegeId || !targetCollegeId || String(user.collegeId) !== String(targetCollegeId)) {
    throw ApiError.forbidden(
      'Cross-college access is denied. You may only access records for your own institution.',
      'COLLEGE_SCOPE_FORBIDDEN',
    );
  }
  return true;
}

export function resolveCollegeScope(user, requestedCollegeId) {
  if (user.role === ROLES.PLATFORM_ADMIN) {
    return requestedCollegeId || null;
  }
  if (!user.collegeId) {
    throw ApiError.forbidden('Your account is not assigned to a college.');
  }
  if (requestedCollegeId && String(requestedCollegeId) !== String(user.collegeId)) {
    throw ApiError.forbidden('You cannot access another college\'s private data.', 'COLLEGE_SCOPE_FORBIDDEN');
  }
  return String(user.collegeId);
}
