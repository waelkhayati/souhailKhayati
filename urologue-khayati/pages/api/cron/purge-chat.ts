import crypto from 'crypto';
import type { NextApiRequest, NextApiResponse } from 'next';
import { getDatabase } from '../../../lib/database';
import { CHAT_RETENTION_DAYS, setChatHeaders } from '../../../lib/live-chat';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  setChatHeaders(res);
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ message: 'Method not allowed.' });
  }

  const secret = process.env.CRON_SECRET;
  const authorization = req.headers.authorization;
  if (!secret || secret.length < 32 || typeof authorization !== 'string') {
    return res.status(401).json({ message: 'Unauthorized.' });
  }
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(authorization);
  if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) {
    return res.status(401).json({ message: 'Unauthorized.' });
  }

  try {
    const sql = getDatabase();
    const deleted = await sql`
      DELETE FROM chat_conversations
      WHERE created_at < now() - (${CHAT_RETENTION_DAYS} * interval '1 day')
      RETURNING id
    `;
    const expiredLimits = await sql`DELETE FROM chat_rate_limits WHERE expires_at < now()`;
    return res.status(200).json({
      deletedConversations: deleted.length,
      deletedRateLimits: expiredLimits.length,
    });
  } catch (error) {
    console.error('Could not purge expired live chats:', error);
    return res.status(503).json({ message: 'Chat cleanup is temporarily unavailable.' });
  }
}
