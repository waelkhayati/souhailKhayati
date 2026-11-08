import type { NextApiRequest, NextApiResponse } from 'next';
import { getDatabase } from '../../../lib/database';
import {
  createAdminSessionToken,
  getAdminSessionSecret,
  setAdminCookie,
  verifyPassword,
  getClientIp,
  checkRateLimit,
  recordFailedLoginAttempt,
  getSecurityHeaders,
} from '../../../lib/admin-auth';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Set security headers
  Object.entries(getSecurityHeaders()).forEach(([key, value]) => {
    res.setHeader(key, value);
  });

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ message: 'Method not allowed.' });
  }

  const clientIp = getClientIp(req);
  const rateLimitCheck = checkRateLimit(clientIp);

  if (!rateLimitCheck.allowed) {
    return res.status(429).json({
      message: `Too many login attempts. Please try again in ${rateLimitCheck.resetInSeconds} seconds.`,
      retryAfter: rateLimitCheck.resetInSeconds,
    });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body ?? {};
  const username = String(body.username ?? '').trim();
  const password = String(body.password ?? '');

  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required.' });
  }

  try {
    const sql = getDatabase();
    const admins = await sql`SELECT username, password_hash FROM admin_credentials WHERE id = 1 LIMIT 1`;
    const admin = admins[0] as { username: string; password_hash: string } | undefined;

    if (!admin || username.toLowerCase() !== admin.username.toLowerCase() || !verifyPassword(password, admin.password_hash)) {
      recordFailedLoginAttempt(clientIp);
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    const sessionToken = createAdminSessionToken(admin.username, await getAdminSessionSecret());
    setAdminCookie(res, sessionToken);

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ ok: true, redirectTo: '/admin' });
  } catch (error) {
    return res.status(500).json({
      message: 'Admin authentication is not configured correctly.',
    });
  }
}
