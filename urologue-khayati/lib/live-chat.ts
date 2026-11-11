import crypto from 'crypto';
import type { NextApiRequest, NextApiResponse } from 'next';
import { getCookieValue, getSecurityHeaders } from './admin-auth';

export const CHAT_RETENTION_DAYS = 30;
export const CHAT_PRIVACY_NOTICE_VERSION = '2026-11-v1';
export const MAX_CHAT_MESSAGE_LENGTH = 1000;

export function isLiveChatEnabled(): boolean {
  return process.env.NEXT_PUBLIC_LIVE_CHAT_ENABLED === 'true';
}

export function setChatHeaders(res: NextApiResponse): void {
  Object.entries(getSecurityHeaders()).forEach(([name, value]) => res.setHeader(name, value));
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
}

export function isSameOriginRequest(req: NextApiRequest): boolean {
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (typeof origin !== 'string' || typeof host !== 'string') return false;

  try {
    return new URL(origin).host.toLowerCase() === host.toLowerCase();
  } catch {
    return false;
  }
}

export function getClientAddress(req: NextApiRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  return typeof forwarded === 'string'
    ? forwarded.split(',')[0].trim()
    : req.socket.remoteAddress || 'unknown';
}

export function createPatientToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function hashPatientToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function patientCookieName(conversationId: string): string {
  return `patient_chat_${conversationId}`;
}

export function setPatientChatCookie(
  res: NextApiResponse,
  conversationId: string,
  token: string
): void {
  const secure = process.env.NODE_ENV === 'production' ? ' Secure;' : '';
  res.setHeader(
    'Set-Cookie',
    `${patientCookieName(conversationId)}=${encodeURIComponent(token)}; Path=/api/chat/${conversationId}; HttpOnly; SameSite=Strict; Max-Age=${CHAT_RETENTION_DAYS * 24 * 60 * 60};${secure}`
  );
}

export function clearPatientChatCookie(res: NextApiResponse, conversationId: string): void {
  const secure = process.env.NODE_ENV === 'production' ? ' Secure;' : '';
  res.setHeader(
    'Set-Cookie',
    `${patientCookieName(conversationId)}=; Path=/api/chat/${conversationId}; HttpOnly; SameSite=Strict; Max-Age=0;${secure}`
  );
}

export function getPatientToken(req: NextApiRequest, conversationId: string): string | null {
  const token = getCookieValue(req.headers.cookie, patientCookieName(conversationId));
  return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null;
}

export function isValidConversationId(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
