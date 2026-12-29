import mongoose from 'mongoose';
import { ApiError } from '../utils/apiError.js';
import { sendError } from '../utils/apiResponse.js';
import { logger } from '../utils/safeLogger.js';

export function notFoundHandler(req, _res, next) {
  next(ApiError.notFound(`Endpoint not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, _req, res, _next) {
  let normalized = err;

  if (err?.type === 'entity.parse.failed') {
    normalized = ApiError.badRequest('Malformed JSON in request body.', undefined, 'INVALID_JSON');
  } else if (err instanceof mongoose.Error.CastError) {
    normalized = ApiError.badRequest(`Invalid identifier format for "${err.path}".`, undefined, 'INVALID_ID');
  } else if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    normalized = ApiError.conflict(`A record with this ${field} already exists.`, 'DUPLICATE_KEY');
  } else if (err?.name === 'MulterError') {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded image exceeds the maximum allowed size.'
        : `File upload error: ${err.message}`;
    normalized = ApiError.badRequest(message, undefined, 'UPLOAD_ERROR');
  } else if (!(err instanceof ApiError)) {
    logger.error('Unhandled server error', { name: err?.name, message: err?.message });
    normalized = new ApiError(500, 'INTERNAL_SERVER_ERROR', 'An unexpected server error occurred.');
  }

  return sendError(res, normalized);
}
