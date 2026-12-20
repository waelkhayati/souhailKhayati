import type { NextApiRequest, NextApiResponse } from 'next';
import { getDatabase } from '../../../lib/database';
import { isTeamChatAuthenticated } from '../../../lib/team-chat-auth';
import {
  CHAT_RETENTION_DAYS,
  isSameOriginRequest,
  isLiveChatEnabled,
  isValidConversationId,
  setChatHeaders,
} from '../../../lib/live-chat';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  setChatHeaders(res);
  if (!isLiveChatEnabled()) {
    return res.status(404).json({ message: 'Live chat is not available.' });
  }
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ message: 'Method not allowed.' });
  }
  if (req.method === 'POST' && !isSameOriginRequest(req)) {
    return res.status(403).json({ message: 'Request origin is not allowed.' });
  }
  try {
    if (!(await isTeamChatAuthenticated(req))) {
      return res.status(401).json({ message: 'Please sign in again.' });
    }

    const sql = getDatabase();
    await sql`DELETE FROM chat_conversations WHERE created_at < now() - (${CHAT_RETENTION_DAYS} * interval '1 day')`;
    if (req.method === 'GET') {
      const conversations = await sql`
        SELECT
          conversation.id,
          conversation.locale,
          conversation.status,
          conversation.created_at,
          conversation.last_message_at,
          latest.sender AS last_message_sender
        FROM chat_conversations AS conversation
        LEFT JOIN LATERAL (
          SELECT sender
          FROM chat_messages
          WHERE conversation_id = conversation.id
          ORDER BY id DESC
          LIMIT 1
        ) AS latest ON true
        ORDER BY
          CASE WHEN conversation.status = 'open' THEN 0 ELSE 1 END,
          conversation.last_message_at DESC
        LIMIT 100
      `;
      return res.status(200).json({ conversations });
    }

    const id = typeof req.body?.conversationId === 'string' ? req.body.conversationId : '';
    if (!isValidConversationId(id)) {
      return res.status(400).json({ message: 'Invalid conversation.' });
    }
    await sql`UPDATE chat_conversations SET status = 'closed' WHERE id = ${id}`;
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Could not access team chat conversations:', error);
    return res.status(503).json({ message: 'The team inbox is temporarily unavailable.' });
  }
}
