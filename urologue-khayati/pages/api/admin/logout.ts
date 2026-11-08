import type { NextApiRequest, NextApiResponse } from 'next';
import { clearAdminCookie, getSecurityHeaders } from '../../../lib/admin-auth';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  // Set security headers
  Object.entries(getSecurityHeaders()).forEach(([key, value]) => {
    res.setHeader(key, value);
  });

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ message: 'Method not allowed.' });
  }

  clearAdminCookie(res);
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ ok: true });
}
