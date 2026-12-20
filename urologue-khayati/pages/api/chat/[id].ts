import type { NextApiRequest, NextApiResponse } from 'next';
import { getDatabase } from '../../../lib/database';
import {
  CHAT_RETENTION_DAYS,
  clearPatientChatCookie,
  getPatientToken,
  hashPatientToken,
  isSameOriginRequest,
  isLiveChatEnabled,
  isValidConversationId,
  MAX_CHAT_MESSAGE_LENGTH,
  setChatHeaders,
} from '../../../lib/live-chat';

type ChatConversation = { id: string; status: 'open' | 'closed' };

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
  if (!['GET', 'POST', 'DELETE'].includes(req.method ?? '')) {
    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ message: 'Method not allowed.' });
  }
  if (req.method !== 'GET' && !isSameOriginRequest(req)) {
    return res.status(403).json({ message: 'Request origin is not allowed.' });
  }

  const id = typeof req.query.id === 'string' ? req.query.id : '';
  if (!isValidConversationId(id)) {
    return res.status(404).json({ message: 'Chat session was not found.' });
  }
  const patientToken = getPatientToken(req, id);
  if (!patientToken) {
    return res.status(401).json({ message: 'Chat session is not valid.' });
  }

  try {
    const sql = getDatabase();
    await sql`DELETE FROM chat_conversations WHERE created_at < now() - (${CHAT_RETENTION_DAYS} * interval '1 day')`;
    const rows = await sql`
      SELECT id, status
      FROM chat_conversations
      WHERE id = ${id} AND access_token_hash = ${hashPatientToken(patientToken)}
      LIMIT 1
    `;
    if (!rows.length) {
      clearPatientChatCookie(res, id);
      return res.status(404).json({ message: 'Chat session has expired or was deleted.' });
    }

    const conversation = rows[0] as ChatConversation;
    if (req.method === 'DELETE') {
      await sql`DELETE FROM chat_conversations WHERE id = ${id}`;
      clearPatientChatCookie(res, id);
      return res.status(200).json({ ok: true });
    }

    if (req.method === 'GET') {
      const after = typeof req.query.after === 'string' && /^\d+$/.test(req.query.after)
        ? Number(req.query.after)
        : 0;
      const messages = await sql`
        SELECT id, sender, message, created_at
        FROM chat_messages
        WHERE conversation_id = ${id} AND id > ${after}
        ORDER BY id ASC
        LIMIT 100
      `;
      return res.status(200).json({
        status: conversation.status,
        messages: messages.map((message) => ({ ...message, id: Number(message.id) })),
      });
    }

    if (conversation.status !== 'open') {
      return res.status(409).json({ message: 'This chat has been closed by the practice.' });
    }

    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const messageId = typeof req.body?.clientMessageId === 'string' ? req.body.clientMessageId : '';
    if (
      !message ||
      Array.from(message).length > MAX_CHAT_MESSAGE_LENGTH ||
      !isValidConversationId(messageId)
    ) {
      return res.status(400).json({ message: 'Enter a message of up to 1,000 characters.' });
    }

    const previous = await sql`
      SELECT id, sender, message, created_at
      FROM chat_messages
      WHERE conversation_id = ${id}
        AND sender = 'visitor'
        AND client_message_id = ${messageId}
      LIMIT 1
    `;
    if (previous.length) {
      return res.status(200).json({
        message: { ...previous[0], id: Number(previous[0].id) },
      });
    }

    const minuteWindow = new Date(Math.floor(Date.now() / 60000) * 60000);
    const limits = await sql`
      INSERT INTO chat_rate_limits (scope_key, window_start, request_count, expires_at)
      VALUES (
        ${`messages:${id}`},
        ${minuteWindow},
        1,
        ${new Date(minuteWindow.getTime() + 24 * 60 * 60 * 1000)}
      )
      ON CONFLICT (scope_key, window_start)
      DO UPDATE SET request_count = chat_rate_limits.request_count + 1
      RETURNING request_count
    `;
    if (Number(limits[0].request_count) > 12) {
      return res.status(429).json({ message: 'Please wait before sending another message.' });
    }

    const inserted = await sql`
      INSERT INTO chat_messages (conversation_id, sender, client_message_id, message)
      VALUES (${id}, 'visitor', ${messageId}, ${message})
      ON CONFLICT (conversation_id, sender, client_message_id)
        WHERE client_message_id IS NOT NULL DO NOTHING
      RETURNING id, sender, message, created_at
    `;
    const savedMessage = inserted[0] ?? (await sql`
      SELECT id, sender, message, created_at
      FROM chat_messages
      WHERE conversation_id = ${id}
        AND sender = 'visitor'
        AND client_message_id = ${messageId}
      LIMIT 1
    `)[0];
    await sql`UPDATE chat_conversations SET last_message_at = now() WHERE id = ${id}`;
    return res.status(201).json({
      message: { ...savedMessage, id: Number(savedMessage.id) },
    });
  } catch (error) {
    console.error('Could not process patient live-chat request:', error);
    return res.status(503).json({ message: 'Chat is temporarily unavailable.' });
  }
}
