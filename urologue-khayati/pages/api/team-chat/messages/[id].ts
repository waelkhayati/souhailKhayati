import type { NextApiRequest, NextApiResponse } from 'next';
import { getDatabase } from '../../../../lib/database';
import { isTeamChatAuthenticated } from '../../../../lib/team-chat-auth';
import {
  isSameOriginRequest,
  isLiveChatEnabled,
  isValidConversationId,
  MAX_CHAT_MESSAGE_LENGTH,
  setChatHeaders,
} from '../../../../lib/live-chat';

export const config = {
  api: {
    bodyParser: { sizeLimit: '4kb' },
  },
};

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
  const conversationId = typeof req.query.id === 'string' ? req.query.id : '';
  if (!isValidConversationId(conversationId)) {
    return res.status(404).json({ message: 'Conversation not found.' });
  }

  try {
    if (!(await isTeamChatAuthenticated(req))) {
      return res.status(401).json({ message: 'Please sign in again.' });
    }

    const sql = getDatabase();
    const conversations = await sql`
      SELECT id, status
      FROM chat_conversations
      WHERE id = ${conversationId}
      LIMIT 1
    `;
    if (!conversations.length) {
      return res.status(404).json({ message: 'Conversation not found.' });
    }
    if (req.method === 'GET') {
      const after = typeof req.query.after === 'string' && /^\d+$/.test(req.query.after)
        ? Number(req.query.after)
        : 0;
      const messages = await sql`
        SELECT id, sender, message, created_at
        FROM chat_messages
        WHERE conversation_id = ${conversationId} AND id > ${after}
        ORDER BY id ASC
        LIMIT 100
      `;
      return res.status(200).json({
        status: conversations[0].status,
        messages: messages.map((message) => ({ ...message, id: Number(message.id) })),
      });
    }

    if (conversations[0].status !== 'open') {
      return res.status(409).json({ message: 'This conversation has been closed.' });
    }
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const clientMessageId = typeof req.body?.clientMessageId === 'string' ? req.body.clientMessageId : '';
    if (
      !message ||
      Array.from(message).length > MAX_CHAT_MESSAGE_LENGTH ||
      !isValidConversationId(clientMessageId)
    ) {
      return res.status(400).json({ message: 'Enter a message of up to 1,000 characters.' });
    }

    const inserted = await sql`
      INSERT INTO chat_messages (conversation_id, sender, client_message_id, message)
      VALUES (${conversationId}, 'team', ${clientMessageId}, ${message})
      ON CONFLICT (conversation_id, sender, client_message_id)
        WHERE client_message_id IS NOT NULL DO NOTHING
      RETURNING id, sender, message, created_at
    `;
    const savedMessage = inserted[0] ?? (await sql`
      SELECT id, sender, message, created_at
      FROM chat_messages
      WHERE conversation_id = ${conversationId}
        AND sender = 'team'
        AND client_message_id = ${clientMessageId}
      LIMIT 1
    `)[0];
    await sql`UPDATE chat_conversations SET last_message_at = now() WHERE id = ${conversationId}`;
    return res.status(201).json({
      message: { ...savedMessage, id: Number(savedMessage.id) },
    });
  } catch (error) {
    console.error('Could not process team chat request:', error);
    return res.status(503).json({ message: 'The team inbox is temporarily unavailable.' });
  }
}
