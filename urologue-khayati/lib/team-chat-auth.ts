import crypto from 'crypto';
import type { NextApiRequest, NextApiResponse } from 'next';
import {
  getAdminSessionSecret,
  getCookieValue,
  getSecurityHeaders,
  verifyPassword,
} from './admin-auth';
import { getDatabase } from './database';

export const TEAM_CHAT_COOKIE_NAME = 'team_chat_session';
export const TEAM_CHAT_SESSION_TTL_SECONDS = 8 * 60 * 60;
const SESSION_SECRET_CACHE_MS = 5 * 60 * 1000;
let cachedSessionSecret: string | null = null;
let cachedSessionSecretAt = 0;

type TeamChatSession = {
  username: string;
  scope: 'team-chat';
  exp: number;
  iat: number;
};

export function createTeamChatSessionToken(username: string, secret: string): string {
  const payload: TeamChatSession = {
    username,
    scope: 'team-chat',
    iat: Date.now(),
    exp: Date.now() + TEAM_CHAT_SESSION_TTL_SECONDS * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(encoded).digest('hex');
  return `${encoded}.${signature}`;
}

export function validateTeamChatSessionToken(
  token: string,
  secret: string
): TeamChatSession | null {
  const [encoded, signature] = token.split('.');
  if (
    token.split('.').length !== 2 ||
    !encoded ||
    !signature ||
    !/^[0-9a-f]{64}$/i.test(signature)
  ) return null;

  const expected = crypto.createHmac('sha256', secret).update(encoded).digest();
  const actual = Buffer.from(signature, 'hex');
  if (actual.length !== expected.length || !crypto.timingSafeEqual(expected, actual)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TeamChatSession;
    if (
      typeof payload.username !== 'string' ||
      payload.scope !== 'team-chat' ||
      typeof payload.exp !== 'number' ||
      payload.exp <= Date.now() ||
      typeof payload.iat !== 'number'
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function setTeamChatCookie(res: NextApiResponse, token: string): void {
  const secure = process.env.NODE_ENV === 'production' ? ' Secure;' : '';
  res.setHeader(
    'Set-Cookie',
    `${TEAM_CHAT_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${TEAM_CHAT_SESSION_TTL_SECONDS};${secure}`
  );
}

export function clearTeamChatCookie(res: NextApiResponse): void {
  const secure = process.env.NODE_ENV === 'production' ? ' Secure;' : '';
  res.setHeader(
    'Set-Cookie',
    `${TEAM_CHAT_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0;${secure}`
  );
}

export async function getTeamChatSessionSecret(): Promise<string> {
  if (cachedSessionSecret && Date.now() - cachedSessionSecretAt < SESSION_SECRET_CACHE_MS) {
    return cachedSessionSecret;
  }
  cachedSessionSecret = await getAdminSessionSecret();
  cachedSessionSecretAt = Date.now();
  return cachedSessionSecret;
}

export async function isTeamChatAuthenticated(req: NextApiRequest): Promise<boolean> {
  const token = getCookieValue(req.headers.cookie, TEAM_CHAT_COOKIE_NAME);
  if (!token) return false;
  return Boolean(validateTeamChatSessionToken(token, await getTeamChatSessionSecret()));
}

export async function authenticateTeamChatUser(username: string, password: string): Promise<string | null> {
  const sql = getDatabase();
  const rows = await sql`SELECT username, password_hash FROM admin_credentials WHERE id = 1 LIMIT 1`;
  const admin = rows[0] as { username: string; password_hash: string } | undefined;
  if (
    !admin ||
    username.toLowerCase() !== admin.username.toLowerCase() ||
    !verifyPassword(password, admin.password_hash)
  ) {
    return null;
  }
  return admin.username;
}

export function applyTeamChatSecurityHeaders(res: NextApiResponse): void {
  Object.entries(getSecurityHeaders()).forEach(([name, value]) => res.setHeader(name, value));
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
}
