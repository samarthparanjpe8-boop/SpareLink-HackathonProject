const crypto = require('crypto');
const env = require('../config/env');
const AppError = require('../utils/AppError');

const CIPHER_ALGO = 'aes-256-gcm';
const IV_LENGTH = 12;

function getEncryptionKeyBuffer() {
  const rawKey = process.env.SPAREBUCKS_ENCRYPTION_KEY || env.SPAREBUCKS_ENCRYPTION_KEY || '';
  if (rawKey) {
    if (/^[a-fA-F0-9]{64}$/.test(rawKey)) {
      return Buffer.from(rawKey, 'hex');
    }
    if (rawKey.length >= 32) {
      return crypto.createHash('sha256').update(rawKey).digest();
    }
    throw new AppError(
      'SPAREBUCKS_ENCRYPTION_KEY must be a 64-char hex key or at least 32 characters',
      500,
      'ENCRYPTION_CONFIG_ERROR'
    );
  }

  if (env.NODE_ENV === 'production') {
    throw new AppError(
      'SPAREBUCKS_ENCRYPTION_KEY must be explicitly configured in production',
      500,
      'ENCRYPTION_CONFIG_ERROR'
    );
  }

  // Deterministic development/test fallback derived from JWT_SECRET (never used in production)
  return crypto
    .createHash('sha256')
    .update(`sparebucks-dev-bank-key:${env.JWT_SECRET}`)
    .digest();
}

function encryptSensitiveField(plaintext) {
  if (typeof plaintext !== 'string' || plaintext.trim().length === 0) {
    throw new AppError('Cannot encrypt empty sensitive value', 400, 'INVALID_INPUT');
  }
  const key = getEncryptionKeyBuffer();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(CIPHER_ALGO, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext.trim(), 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `v1:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptSensitiveField(payload) {
  if (typeof payload !== 'string' || !payload.startsWith('v1:')) {
    throw new AppError('Invalid encrypted field format', 500, 'DECRYPTION_FAILED');
  }
  const parts = payload.split(':');
  if (parts.length !== 4) {
    throw new AppError('Malformed encrypted field payload', 500, 'DECRYPTION_FAILED');
  }
  const [, ivHex, tagHex, dataHex] = parts;
  const key = getEncryptionKeyBuffer();
  const decipher = crypto.createDecipheriv(CIPHER_ALGO, key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

function maskAccountNumber(accountNumber) {
  const digits = String(accountNumber || '').replace(/\s+/g, '');
  if (digits.length <= 4) return '*'.repeat(digits.length);
  return `${'*'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

function maskIfsc(ifsc) {
  const clean = String(ifsc || '').trim().toUpperCase();
  if (clean.length <= 4) return '****';
  return `${clean.slice(0, 4)}****${clean.slice(-3)}`;
}

function computeHmacSignature(rawBody, secret) {
  const bodyBuf = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody || ''), 'utf8');
  return crypto.createHmac('sha256', secret).update(bodyBuf).digest('hex');
}

function verifyHmacSignature(rawBody, receivedSignature, secret) {
  if (!receivedSignature || !secret) return false;
  const cleaned = String(receivedSignature).trim().replace(/^sha256=/i, '');
  if (!/^[a-fA-F0-9]{64}$/.test(cleaned)) return false;

  const expectedHex = computeHmacSignature(rawBody, secret);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const receivedBuf = Buffer.from(cleaned.toLowerCase(), 'hex');
  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

function generateId(prefix) {
  const year = new Date().getUTCFullYear();
  return `${prefix}-${year}-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
}

function hashRequestPayload(payload) {
  return crypto.createHash('sha256').update(JSON.stringify(payload || {})).digest('hex');
}

module.exports = {
  encryptSensitiveField,
  decryptSensitiveField,
  maskAccountNumber,
  maskIfsc,
  computeHmacSignature,
  verifyHmacSignature,
  generateId,
  hashRequestPayload,
};
