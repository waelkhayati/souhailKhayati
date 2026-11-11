import crypto from 'crypto';
import type { NextApiRequest, NextApiResponse } from 'next';
import { getDatabase } from '../../../lib/database';
import {
  checkRateLimit,
  recordFailedLoginAttempt,
} from '../../../lib/admin-auth';
import {
  getClientAddress,
  isLiveChatEnabled,
  isSameOriginRequest,
  setChatHeaders,
} from '../../../lib/live-chat';
import {
  authenticateTeamChatUser,
  createTeamChatSessionToken,
  getTeamChatSessionSecret,
  setTeamChatCookie,
} from '../../../lib/team-chat-auth';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  setChatHeaders(res);
  if (!isLiveChatEnabled()) {
    return res.status(404).json({ message: 'Live chat is not available.' });
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ message: 'Method not allowed.' });
  }
  if (!isSameOriginRequest(req)) {
    return res.status(403).json({ message: 'Request origin is not allowed.' });
  }

  const address = getClientAddress(req);
  const rateLimit = checkRateLimit(address);
  if (!rateLimit.allowed) {
    res.setHeader('Retry-After', String(rateLimit.resetInSeconds));
    return res.status(429).json({ message: 'Too many login attempts. Please try again later.' });
  }
  const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!username || username.length > 100 || !password || password.length > 1024) {
    return res.status(400).json({ message: 'Enter the team username and password.' });
  }

  try {
    const sql = getDatabase();
    const sessionSecret = await getTeamChatSessionSecret();
    const addressHash = crypto
      .createHmac('sha256', sessionSecret)
      .update(getClientAddress(req))
      .digest('hex');
    const loginWindow = new Date(Math.floor(Date.now() / (15 * 60 * 1000)) * 15 * 60 * 1000);
    const limits = await sql`
      INSERT INTO chat_rate_limits (scope_key, window_start, request_count, expires_at)
      VALUES (
        ${`login:${addressHash}`},
        ${loginWindow},
        1,
        ${new Date(loginWindow.getTime() + 24 * 60 * 60 * 1000)}
      )
      ON CONFLICT (scope_key, window_start)
      DO UPDATE SET request_count = chat_rate_limits.request_count + 1
      RETURNING request_count
    `;
    if (Number(limits[0].request_count) > 10) {
      return res.status(429).json({ message: 'Too many login attempts. Please try again later.' });
    }

    const authenticatedUsername = await authenticateTeamChatUser(username, password);
    if (!authenticatedUsername) {
      recordFailedLoginAttempt(address);
      return res.status(401).json({ message: 'The username or password is incorrect.' });
    }

    const token = createTeamChatSessionToken(authenticatedUsername, sessionSecret);
    setTeamChatCookie(res, token);
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Team inbox sign-in failed:', error);
    return res.status(503).json({ message: 'Team sign-in is temporarily unavailable.' });
  }
}
