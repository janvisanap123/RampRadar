// Safe logger that strips known secret field names so API keys, passwords, and tokens never leak.
const REDACTED_KEYS = new Set([
  'password',
  'passwordHash',
  'token',
  'accessToken',
  'refreshToken',
  'authorization',
  'gemmaApiKey',
  'apiKey',
]);

function redact(value) {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(redact);
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    out[k] = REDACTED_KEYS.has(k) ? '[REDACTED]' : redact(v);
  }
  return out;
}

export const logger = {
  info(message, meta) {
    console.log(`[RampRadar] ${message}`, meta ? JSON.stringify(redact(meta)) : '');
  },
  warn(message, meta) {
    console.warn(`[RampRadar WARN] ${message}`, meta ? JSON.stringify(redact(meta)) : '');
  },
  error(message, meta) {
    console.error(`[RampRadar ERROR] ${message}`, meta ? JSON.stringify(redact(meta)) : '');
  },
};
