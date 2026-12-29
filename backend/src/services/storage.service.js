import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import { ApiError } from '../utils/apiError.js';

/**
 * Checks real file magic bytes (signatures) so a malicious file renamed to .jpg is rejected.
 */
export function detectImageMimeType(buffer) {
  if (!buffer || buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'image/png';
  }
  // WebP: "RIFF".... "WEBP"
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

/**
 * Validates and saves an uploaded image buffer under a random UUID filename.
 * Replace this service with S3/Cloudinary/Supabase Storage for stateless cloud deploys.
 */
export async function saveValidatedImage(file) {
  if (!file || !file.buffer) {
    throw ApiError.badRequest('Image file is missing.', undefined, 'IMAGE_MISSING');
  }
  if (file.buffer.length > env.maxImageSizeBytes) {
    throw ApiError.badRequest(
      `Image exceeds maximum size of ${Math.round(env.maxImageSizeBytes / (1024 * 1024))} MB.`,
      undefined,
      'IMAGE_TOO_LARGE',
    );
  }

  const detectedMime = detectImageMimeType(file.buffer);
  if (!detectedMime) {
    throw ApiError.badRequest(
      'Invalid image content. Only authentic JPEG, PNG, or WebP files are accepted.',
      undefined,
      'INVALID_IMAGE_SIGNATURE',
    );
  }

  await fs.mkdir(env.uploadDir, { recursive: true });
  const ext = MIME_TO_EXT[detectedMime];
  const storageKey = `${crypto.randomUUID()}${ext}`;
  const fullPath = path.join(env.uploadDir, storageKey);

  // Guard against any path traversal
  if (!path.resolve(fullPath).startsWith(path.resolve(env.uploadDir))) {
    throw ApiError.badRequest('Invalid storage path.');
  }

  await fs.writeFile(fullPath, file.buffer);

  return {
    storageKey,
    url: `${env.publicApiBaseUrl}/uploads/${storageKey}`,
    originalName: String(file.originalname || '').slice(0, 120),
    mimeType: detectedMime,
    sizeBytes: file.buffer.length,
    uploadedAt: new Date(),
  };
}

export async function readImageBufferByKey(storageKey) {
  if (!storageKey || storageKey.includes('..') || path.isAbsolute(storageKey)) {
    throw ApiError.badRequest('Invalid image storage key.');
  }
  const fullPath = path.join(env.uploadDir, storageKey);
  if (!path.resolve(fullPath).startsWith(path.resolve(env.uploadDir))) {
    throw ApiError.badRequest('Invalid image storage path.');
  }
  return fs.readFile(fullPath);
}
