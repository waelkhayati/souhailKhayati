import crypto from 'crypto';
import type { NextApiRequest, NextApiResponse } from 'next';
import { getDatabase } from './database';

export const ADMIN_COOKIE_NAME = 'admin_session';
export const ADMIN_SESSION_TTL_MS = 1000 * 60 * 60 * 8;
const ADMIN_HASH_ITERATIONS = 200000;
const ADMIN_HASH_LENGTH = 32;

// Rate limiting: max 5 failed attempts per 15 minutes per IP
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;
const loginAttempts = new Map<string, { count: number; resetTime: number }>();

export type AdminSessionPayload = {
  username: string;
  exp: number;
  iat: number;
};

export async function getAdminSessionSecret(): Promise<string> {
  const sql = getDatabase();
  const rows = await sql`SELECT session_secret FROM admin_settings WHERE id = 1 LIMIT 1`;
  const sessionSecret = rows[0]?.session_secret;

  if (typeof sessionSecret !== 'string' || !sessionSecret) {
    throw new Error('Admin session secret is missing from the database. Run npm run db:setup.');
  }

  return sessionSecret;
}

export function createPasswordHash(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto
    .pbkdf2Sync(password, salt, ADMIN_HASH_ITERATIONS, ADMIN_HASH_LENGTH, 'sha256')
    .toString('hex');

  return `${salt}:${hash}`;
}

export function verifyPassword(candidatePassword: string, storedHash: string): boolean {
  const [salt, expectedHash] = storedHash.split(':');

  if (!salt || !expectedHash) {
    return false;
  }

  const candidateHash = crypto
    .pbkdf2Sync(candidatePassword, salt, ADMIN_HASH_ITERATIONS, ADMIN_HASH_LENGTH, 'sha256')
    .toString('hex');

  if (candidateHash.length !== expectedHash.length) {
    return false;
  }

  try {
    return crypto.timingSafeEqual(
      Buffer.from(candidateHash, 'hex') as any,
      Buffer.from(expectedHash, 'hex') as any
    );
  } catch {
    return false;
  }
}

export function createAdminSessionToken(username: string, sessionSecret: string): string {
  const payload: AdminSessionPayload = {
    username,
    iat: Date.now(),
    exp: Date.now() + ADMIN_SESSION_TTL_MS,
  };

  const base64Payload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', sessionSecret)
    .update(base64Payload)
    .digest('hex');

  return `${base64Payload}.${signature}`;
}

export function validateAdminSessionToken(token: string, sessionSecret: string): AdminSessionPayload | null {
  if (!token) {
    return null;
  }

  const [base64Payload, signature] = token.split('.');

  if (!base64Payload || !signature) {
    return null;
  }

  const expectedSignature = crypto
    .createHmac('sha256', sessionSecret)
    .update(base64Payload)
    .digest('hex');

  try {
    const safeEqual = crypto.timingSafeEqual(
      Buffer.from(expectedSignature, 'hex') as any,
      Buffer.from(signature, 'hex') as any
    );

    if (!safeEqual) {
      return null;
    }
  } catch {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(base64Payload, 'base64url').toString('utf8')
    ) as AdminSessionPayload;

    if (!payload.username || typeof payload.exp !== 'number' || payload.exp <= Date.now()) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export function getCookieValue(rawCookieHeader: string | undefined, cookieName: string): string | null {
  if (!rawCookieHeader) {
    return null;
  }

  const cookies = rawCookieHeader.split(';').map((item) => item.trim());
  const match = cookies.find((cookie) => cookie.startsWith(`${cookieName}=`));

  if (!match) {
    return null;
  }

  return decodeURIComponent(match.slice(cookieName.length + 1));
}

export function setAdminCookie(res: NextApiResponse, token: string): void {
  const isProduction = process.env.NODE_ENV === 'production';
  const cookieValue = `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(
    ADMIN_SESSION_TTL_MS / 1000
  )}; ${isProduction ? 'Secure;' : ''}`.trim();

  res.setHeader('Set-Cookie', cookieValue);
}

export function clearAdminCookie(res: NextApiResponse): void {
  const cookieValue = `${ADMIN_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; ${
    process.env.NODE_ENV === 'production' ? 'Secure;' : ''
  }`.trim();

  res.setHeader('Set-Cookie', cookieValue);
}

export async function getAdminSessionFromRequest(req: NextApiRequest): Promise<AdminSessionPayload | null> {
  const cookieHeader = req.headers.cookie;
  const token = getCookieValue(cookieHeader, ADMIN_COOKIE_NAME);

  if (!token) {
    return null;
  }

  try {
    return validateAdminSessionToken(token, await getAdminSessionSecret());
  } catch {
    return null;
  }
}

export async function isAdminAuthenticated(req: NextApiRequest): Promise<boolean> {
  return Boolean(await getAdminSessionFromRequest(req));
}

export function getClientIp(req: NextApiRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

export function checkRateLimit(clientIp: string): { allowed: boolean; attemptsRemaining: number; resetInSeconds: number } {
  const now = Date.now();
  const record = loginAttempts.get(clientIp);

  if (!record) {
    loginAttempts.set(clientIp, { count: 0, resetTime: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, attemptsRemaining: MAX_LOGIN_ATTEMPTS, resetInSeconds: Math.ceil(RATE_LIMIT_WINDOW_MS / 1000) };
  }

  if (now >= record.resetTime) {
    const newRecord = { count: 0, resetTime: now + RATE_LIMIT_WINDOW_MS };
    loginAttempts.set(clientIp, newRecord);
    return { allowed: true, attemptsRemaining: MAX_LOGIN_ATTEMPTS, resetInSeconds: Math.ceil(RATE_LIMIT_WINDOW_MS / 1000) };
  }

  const allowed = record.count < MAX_LOGIN_ATTEMPTS;
  const attemptsRemaining = Math.max(0, MAX_LOGIN_ATTEMPTS - record.count);
  const resetInSeconds = Math.ceil((record.resetTime - now) / 1000);

  return { allowed, attemptsRemaining, resetInSeconds };
}

export function recordFailedLoginAttempt(clientIp: string): void {
  const record = loginAttempts.get(clientIp);
  if (record) {
    record.count++;
  }
}

export function getSecurityHeaders(): Record<string, string> {
  return {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
  };
}
