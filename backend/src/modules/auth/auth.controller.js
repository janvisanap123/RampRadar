import { env } from '../../config/env.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { decryptCookieValue, encryptCookieValue } from '../../utils/security.js';
import {
  loginUser,
  logoutUser,
  refreshSession,
  registerStudent,
  requestPasswordReset,
  resetPassword,
} from './auth.service.js';

function cookieBaseOptions() {
  const sameSite = env.cookieSameSite === 'none' ? 'none' : env.cookieSameSite === 'strict' ? 'strict' : 'lax';
  return {
    httpOnly: true,
    secure: env.isProd || sameSite === 'none',
    sameSite,
    path: '/',
  };
}

function setAuthCookies(res, accessToken, refreshToken) {
  const base = cookieBaseOptions();
  // Store JWTs encrypted with AES-256-GCM inside HttpOnly cookies
  res.cookie('rr_access_token', encryptCookieValue(accessToken), { ...base, maxAge: 15 * 60 * 1000 });
  res.cookie('rr_refresh_token', encryptCookieValue(refreshToken), { ...base, maxAge: 7 * 24 * 60 * 60 * 1000 });
}

function clearAuthCookies(res) {
  const base = cookieBaseOptions();
  res.clearCookie('rr_access_token', base);
  res.clearCookie('rr_refresh_token', base);
}

export async function register(req, res) {
  const session = await registerStudent(req.body);
  setAuthCookies(res, session.accessToken, session.refreshToken);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Student account registered successfully.',
    data: session,
  });
}

export async function login(req, res) {
  const session = await loginUser(req.body);
  setAuthCookies(res, session.accessToken, session.refreshToken);
  return sendSuccess(res, {
    message: 'Signed in successfully.',
    data: session,
  });
}

export async function refresh(req, res) {
  let rawToken = req.body.refreshToken || null;
  if (!rawToken && req.cookies?.rr_refresh_token) {
    try {
      rawToken = decryptCookieValue(req.cookies.rr_refresh_token);
    } catch {
      rawToken = null;
    }
  }
  const session = await refreshSession(rawToken);
  setAuthCookies(res, session.accessToken, session.refreshToken);
  return sendSuccess(res, {
    message: 'Session refreshed.',
    data: session,
  });
}

export async function logout(req, res) {
  await logoutUser(req.user);
  clearAuthCookies(res);
  return sendSuccess(res, { message: 'Signed out successfully.' });
}

export async function forgotPassword(req, res) {
  const data = await requestPasswordReset(req.body.email);
  return sendSuccess(res, {
    message:
      'If an account exists for that email, a password reset request has been recorded. (SMTP email delivery must be configured for production.)',
    data,
  });
}

export async function handleResetPassword(req, res) {
  const data = await resetPassword(req.body);
  return sendSuccess(res, {
    message: 'Password has been reset successfully. Please sign in again.',
    data,
  });
}

export async function me(req, res) {
  return sendSuccess(res, {
    message: 'Current user profile retrieved.',
    data: req.user.toSafeJSON(),
  });
}
