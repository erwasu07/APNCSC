import crypto from 'crypto';
import dns from 'dns/promises';
import net from 'net';

export const STAFF_SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
export const MIN_ADMIN_TOKEN_LENGTH = 32;

export interface StaffSessionClaims {
  sub: string;
  role: 'staff_operator';
  displayName: string;
  iat: number;
  exp: number;
}

export interface ServerAdminConfig {
  configured: boolean;
  username: string;
  password: string;
  tokenSecret: string;
  missing: string[];
}

export function getServerAdminConfig(): ServerAdminConfig {
  const username = (process.env.ADMIN_USER || '').trim();
  const password = (process.env.ADMIN_PASS || '').trim();
  const tokenSecret = (process.env.ADMIN_TOKEN || '').trim();

  const missing: string[] = [];
  if (!username) missing.push('ADMIN_USER');
  if (!password) missing.push('ADMIN_PASS');
  if (!tokenSecret || tokenSecret.length < MIN_ADMIN_TOKEN_LENGTH) {
    missing.push(`ADMIN_TOKEN (min ${MIN_ADMIN_TOKEN_LENGTH} chars)`);
  }

  return {
    configured: missing.length === 0,
    username,
    password,
    tokenSecret,
    missing,
  };
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function toBase64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function fromBase64Url(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(padLen), 'base64');
}

export function signStaffSessionToken(
  username: string,
  secret: string,
  options?: { nowMs?: number; ttlMs?: number; displayName?: string }
): { token: string; claims: StaffSessionClaims } {
  if (!secret || secret.length < MIN_ADMIN_TOKEN_LENGTH) {
    throw new Error(`ADMIN_TOKEN must be at least ${MIN_ADMIN_TOKEN_LENGTH} characters.`);
  }
  const nowMs = options?.nowMs ?? Date.now();
  const ttlMs = options?.ttlMs ?? STAFF_SESSION_TTL_MS;
  const claims: StaffSessionClaims = {
    sub: username,
    role: 'staff_operator',
    displayName: options?.displayName || username,
    iat: nowMs,
    exp: nowMs + ttlMs,
  };
  const payloadB64 = toBase64Url(JSON.stringify(claims));
  const sigB64 = toBase64Url(crypto.createHmac('sha256', secret).update(payloadB64).digest());
  return { token: `${payloadB64}.${sigB64}`, claims };
}

export function verifyStaffSessionToken(
  token: string,
  secret: string,
  nowMs: number = Date.now()
): StaffSessionClaims | null {
  if (!token || !secret || secret.length < MIN_ADMIN_TOKEN_LENGTH) {
    return null;
  }
  const parts = String(token).trim().split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSigB64 = toBase64Url(crypto.createHmac('sha256', secret).update(payloadB64).digest());
  if (!timingSafeStringEqual(sigB64, expectedSigB64)) {
    return null;
  }

  try {
    const parsed = JSON.parse(fromBase64Url(payloadB64).toString('utf-8')) as StaffSessionClaims;
    if (
      !parsed ||
      typeof parsed.sub !== 'string' ||
      !parsed.sub ||
      parsed.role !== 'staff_operator' ||
      typeof parsed.exp !== 'number' ||
      typeof parsed.iat !== 'number'
    ) {
      return null;
    }
    if (nowMs >= parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

// Reverse-proxy-safe sliding window rate limiter for staff login
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 10;
const loginAttemptBuckets = new Map<string, number[]>();

export function checkLoginRateLimit(clientIp: string, nowMs: number = Date.now()): {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
} {
  const key = String(clientIp || 'unknown').trim();
  const cutoff = nowMs - LOGIN_WINDOW_MS;
  const existing = (loginAttemptBuckets.get(key) || []).filter((ts) => ts > cutoff);
  if (existing.length >= LOGIN_MAX_ATTEMPTS) {
    const oldest = existing[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + LOGIN_WINDOW_MS - nowMs) / 1000));
    loginAttemptBuckets.set(key, existing);
    return { allowed: false, retryAfterSeconds, remaining: 0 };
  }
  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.max(0, LOGIN_MAX_ATTEMPTS - existing.length),
  };
}

export function recordFailedLoginAttempt(clientIp: string, nowMs: number = Date.now()): void {
  const key = String(clientIp || 'unknown').trim();
  const cutoff = nowMs - LOGIN_WINDOW_MS;
  const existing = (loginAttemptBuckets.get(key) || []).filter((ts) => ts > cutoff);
  existing.push(nowMs);
  loginAttemptBuckets.set(key, existing);
}

export function clearLoginRateLimit(clientIp: string): void {
  loginAttemptBuckets.delete(String(clientIp || 'unknown').trim());
}

function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map((p) => Number(p));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // Multicast / reserved
    return false;
  }
  if (net.isIPv6(normalized)) {
    if (normalized === '::' || normalized === '::1') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // Unique local
    if (normalized.startsWith('fe80:')) return true; // Link local
    if (normalized.startsWith('::ffff:')) {
      return isPrivateOrReservedIp(normalized.slice(7));
    }
    return false;
  }
  return true;
}

export async function assertSafeExternalHttpUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(String(rawUrl || '').trim());
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Official source URL must use http:// or https://.');
  }
  const hostname = parsed.hostname.trim().toLowerCase();
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.arpa')
  ) {
    throw new Error('Blocked internal or local hostname.');
  }

  if (net.isIP(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new Error('Blocked private or reserved IP address.');
    }
    return parsed;
  }

  const resolved = await dns.lookup(hostname, { all: true });
  if (!Array.isArray(resolved) || resolved.length === 0) {
    throw new Error('Could not resolve external hostname.');
  }
  for (const addr of resolved) {
    if (isPrivateOrReservedIp(addr.address)) {
      throw new Error('Blocked hostname resolving to a private or internal network address.');
    }
  }
  return parsed;
}
