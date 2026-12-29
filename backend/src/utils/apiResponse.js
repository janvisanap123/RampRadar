/**
 * Standardised API response envelope so every frontend screen parses responses uniformly.
 */
export function sendSuccess(res, { statusCode = 200, message = 'OK', data = null, meta = undefined } = {}) {
  const payload = { success: true, message, data };
  if (meta !== undefined) payload.meta = meta;
  return res.status(statusCode).json(payload);
}

export function sendError(res, error) {
  const statusCode = error.statusCode || 500;
  const payload = {
    success: false,
    error: {
      code: error.code || 'INTERNAL_SERVER_ERROR',
      message: error.isOperational ? error.message : 'An unexpected server error occurred.',
    },
  };
  if (error.details !== undefined && error.isOperational) {
    payload.error.details = error.details;
  }
  return res.status(statusCode).json(payload);
}
