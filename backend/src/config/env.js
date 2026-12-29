import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load backend/.env when present (never fails if variables are injected by hosting platform)
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// STRICT PROJECT-WIDE AI MODEL ALLOWLIST:
// Only officially supported Google DeepMind Gemma 4 model identifiers are allowed.
export const ALLOWED_GEMMA_MODELS = Object.freeze([
  'gemma-4-31b-it',
  'gemma-4-26b-a4b-it',
]);

function validateGemmaModelId(rawId) {
  const modelId = (rawId || 'gemma-4-31b-it').trim();
  if (!ALLOWED_GEMMA_MODELS.includes(modelId)) {
    throw new Error(
      `Prohibited AI model "${modelId}". RampRadar allows ONLY Google Gemma 4 models: ${ALLOWED_GEMMA_MODELS.join(', ')}.`,
    );
  }
  return modelId;
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 5000),
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  publicApiBaseUrl: (process.env.PUBLIC_API_BASE_URL || 'http://localhost:5000').replace(/\/$/, ''),

  mongoUri: process.env.MONGODB_URI || '',

  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET ||
    (process.env.NODE_ENV === 'production' ? '' : 'dev_only_access_secret_change_before_production_32chars'),
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET ||
    (process.env.NODE_ENV === 'production' ? '' : 'dev_only_refresh_secret_change_before_production_32chars'),
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',

  // 32-byte key (64 hex characters) for AES-256-GCM encrypted HttpOnly auth cookies
  cookieEncryptionKey:
    process.env.COOKIE_ENCRYPTION_KEY ||
    (process.env.NODE_ENV === 'production'
      ? ''
      : '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'),
  // Use 'none' ONLY in HTTPS cross-origin deployments (e.g. Cloudflare frontend -> Render backend)
  cookieSameSite: (process.env.COOKIE_SAME_SITE || (process.env.NODE_ENV === 'production' ? 'none' : 'lax')).toLowerCase(),

  uploadDir: path.resolve(__dirname, '../../', process.env.UPLOAD_DIR || 'uploads'),
  maxImageSizeBytes: Number(process.env.MAX_IMAGE_SIZE_MB || 5) * 1024 * 1024,

  // Official Google Gemma 4 ONLY — backend-only secret
  gemmaApiKey: (process.env.GEMMA_API_KEY || '').trim(),
  gemmaModelId: validateGemmaModelId(process.env.GEMMA_MODEL_ID),
  gemmaTimeoutMs: Number(process.env.GEMMA_REQUEST_TIMEOUT_MS || 25000),
};

export function assertProductionSecrets() {
  if (!env.isProd) return;
  const missing = [];
  if (!env.mongoUri) missing.push('MONGODB_URI');
  if (!process.env.JWT_ACCESS_SECRET || env.jwtAccessSecret.length < 32) {
    missing.push('JWT_ACCESS_SECRET (min 32 chars)');
  }
  if (!process.env.JWT_REFRESH_SECRET || env.jwtRefreshSecret.length < 32) {
    missing.push('JWT_REFRESH_SECRET (min 32 chars)');
  }
  if (!process.env.COOKIE_ENCRYPTION_KEY || !/^[0-9a-fA-F]{64}$/.test(env.cookieEncryptionKey)) {
    missing.push('COOKIE_ENCRYPTION_KEY (64 hex chars / 32 bytes)');
  }
  if (missing.length > 0) {
    throw new Error(`Missing required production environment variables: ${missing.join(', ')}`);
  }
}
