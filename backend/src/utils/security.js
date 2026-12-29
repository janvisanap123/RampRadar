import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const BCRYPT_ROUNDS = 12;

export async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, BCRYPT_ROUNDS);
}

export async function verifyPassword(plainPassword, passwordHash) {
  return bcrypt.compare(plainPassword, passwordHash);
}

export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      collegeId: user.collegeId ? String(user.collegeId) : null,
    },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpiresIn },
  );
}

export function signRefreshToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      type: 'refresh',
      jti: crypto.randomUUID(),
    },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn },
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtAccessSecret);
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, env.jwtRefreshSecret);
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateRandomToken(byteLength = 32) {
  return crypto.randomBytes(byteLength).toString('hex');
}

function getCookieKeyBuffer() {
  const keyHex = env.cookieEncryptionKey || '';
  if (/^[0-9a-fA-F]{64}$/.test(keyHex)) {
    return Buffer.from(keyHex, 'hex');
  }
  // Safe fallback derivation only if a custom string was supplied in non-prod
  return crypto.createHash('sha256').update(String(keyHex)).digest();
}

/**
 * Encrypts sensitive cookie payloads (like JWTs) using AES-256-GCM authenticated encryption.
 * Even if someone inspects the raw cookie string, they cannot read the JWT, role, or user ID,
 * and modifying a single character invalidates the authentication tag immediately.
 * Format: <iv_hex>.<authTag_hex>.<ciphertext_hex>
 */
export function encryptCookieValue(plainText) {
  const key = getCookieKeyBuffer();
  const iv = crypto.randomBytes(12); // Recommended 96-bit IV for GCM
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(String(plainText), 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}.${authTag.toString('hex')}.${encrypted.toString('hex')}`;
}

/**
 * Decrypts and authenticates an AES-256-GCM encrypted cookie string.
 * Throws if the cookie was tampered with, corrupted, or encrypted with a different key.
 */
export function decryptCookieValue(payload) {
  const parts = String(payload || '').split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed encrypted cookie payload.');
  }
  const [ivHex, authTagHex, dataHex] = parts;
  const key = getCookieKeyBuffer();
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const encrypted = Buffer.from(dataHex, 'hex');
  if (iv.length !== 12 || authTag.length !== 16) {
    throw new Error('Invalid encrypted cookie parameters.');
  }
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString('utf8');
}
