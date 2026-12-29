import multer from 'multer';
import { env } from '../config/env.js';
import { ApiError } from '../utils/apiError.js';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

// Store files temporarily in memory so we can inspect REAL magic bytes and EXIF
// before ever writing a file to disk or sending it to Gemma 4.
const storage = multer.memoryStorage();

function fileFilter(_req, file, cb) {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return cb(
      ApiError.badRequest(
        'Only JPEG, PNG, and WebP images are permitted.',
        undefined,
        'INVALID_IMAGE_TYPE',
      ),
    );
  }
  return cb(null, true);
}

export const imageUpload = multer({
  storage,
  limits: {
    fileSize: env.maxImageSizeBytes,
    files: 5,
  },
  fileFilter,
});
