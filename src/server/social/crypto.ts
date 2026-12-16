import crypto from 'crypto';
import type { EncryptedTokenPayload } from './types';

const AES_ALGORITHM = 'aes-256-gcm';
const KEY_VERSION = 'v1';

/**
 * Resolves the 32-byte encryption key used for AES-256-GCM at-rest token storage.
 * Prefers SOCIAL_TOKEN_ENCRYPTION_KEY. In preview/local dev without a dedicated key,
 * derives a deterministic fallback key from ADMIN_TOKEN / process environment while
 * explicitly surfacing `configured: false` in security readiness diagnostics.
 */
export function getSocialEncryptionKeyStatus(): {
  key: Buffer;
  configured: boolean;
  source: 'SOCIAL_TOKEN_ENCRYPTION_KEY' | 'ADMIN_TOKEN_DERIVED' | 'EPHEMERAL_DEV';
} {
  const dedicated = (process.env.SOCIAL_TOKEN_ENCRYPTION_KEY || '').trim();
  if (dedicated.length >= 16) {
    return {
      key: crypto.createHash('sha256').update(`cscdost-social-enc:${dedicated}`, 'utf8').digest(),
      configured: true,
      source: 'SOCIAL_TOKEN_ENCRYPTION_KEY',
    };
  }

  const adminToken = (process.env.ADMIN_TOKEN || '').trim();
  if (adminToken.length >= 16) {
    return {
      key: crypto.createHash('sha256').update(`cscdost-social-fallback:${adminToken}`, 'utf8').digest(),
      configured: false,
      source: 'ADMIN_TOKEN_DERIVED',
    };
  }

  const g = globalThis as typeof globalThis & { __cscSocialDevKey?: Buffer };
  if (!g.__cscSocialDevKey) {
    // Stable within single process lifetime for preview/tests only
    const seed = `${process.cwd()}:${process.env.APP_URL || 'local'}:social-dev`;
    g.__cscSocialDevKey = crypto.createHash('sha256').update(seed, 'utf8').digest();
  }
  return {
    key: g.__cscSocialDevKey,
    configured: false,
    source: 'EPHEMERAL_DEV',
  };
}

export function fingerprintToken(rawToken: string): string {
  const clean = String(rawToken || '').trim();
  if (!clean) return 'none';
  const digest = crypto.createHash('sha256').update(clean, 'utf8').digest('hex');
  return `sha256:${digest.slice(0, 12)}`;
}

export function encryptSocialToken(plaintextToken: string): EncryptedTokenPayload {
  const raw = String(plaintextToken || '').trim();
  if (!raw) {
    throw new Error('Cannot encrypt empty social access token.');
  }
  const { key } = getSocialEncryptionKeyStatus();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(AES_ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(raw, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    ciphertext: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
    keyVersion: KEY_VERSION,
    fingerprint: fingerprintToken(raw),
  };
}

export function decryptSocialToken(payload: EncryptedTokenPayload): string {
  if (!payload || !payload.ciphertext || !payload.iv || !payload.authTag) {
    throw new Error('Encrypted token payload is incomplete.');
  }
  const { key } = getSocialEncryptionKeyStatus();
  const decipher = crypto.createDecipheriv(
    AES_ALGORITHM,
    key,
    Buffer.from(payload.iv, 'base64')
  );
  decipher.setAuthTag(Buffer.from(payload.authTag, 'base64'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(payload.ciphertext, 'base64')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

export function computeArticleContentFingerprint(input: {
  articleId: string;
  canonicalUrl: string;
  title: string;
  category: string;
}): string {
  const norm = [
    String(input.articleId || '').trim().toLowerCase(),
    String(input.canonicalUrl || '').trim().toLowerCase(),
    String(input.title || '').trim().toLowerCase().replace(/\s+/g, ' '),
    String(input.category || '').trim().toLowerCase(),
  ].join('|');
  return crypto.createHash('sha256').update(norm, 'utf8').digest('hex').slice(0, 32);
}

/**
 * Strips access tokens, app secrets, Bearer headers, and signature params from error strings
 * before logging or persisting in social_publish_attempts / social_audit_logs.
 */
export function redactSensitiveText(input: unknown): string {
  let str = String(input ?? '');
  str = str.replace(/access_token=[^&\s"']+/gi, 'access_token=[REDACTED]');
  str = str.replace(/client_secret=[^&\s"']+/gi, 'client_secret=[REDACTED]');
  str = str.replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]');
  str = str.replace(/EAA[A-Za-z0-9]{15,}/g, 'EAA[REDACTED]');
  return str.slice(0, 800);
}

/**
 * Prevents spreadsheet formula injection (=, +, -, @, tab, CR) during CSV export.
 */
export function escapeCsvCell(value: unknown): string {
  let text = String(value ?? '');
  text = redactSensitiveText(text);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  const escaped = text.replace(/"/g, '""');
  return `"${escaped}"`;
}
