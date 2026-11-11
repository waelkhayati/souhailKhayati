import crypto from 'crypto';
import type { NextApiRequest, NextApiResponse } from 'next';
import { getDatabase } from '../../../lib/database';
import {
  CHAT_PRIVACY_NOTICE_VERSION,
  CHAT_RETENTION_DAYS,
  createPatientToken,
  getClientAddress,
  hashPatientToken,
  isLiveChatEnabled,
  isSameOriginRequest,
  setChatHeaders,
  setPatientChatCookie,
} from '../../../lib/live-chat';

const SITE_URL = 'https://urologe-khayati.at';
const supportedLocales = new Set(['de-AT', 'en-US', 'fr-FR', 'it-IT', 'ar_001']);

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
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ message: 'Method not allowed.' });
  }
  if (!isSameOriginRequest(req)) {
    return res.status(403).json({ message: 'Request origin is not allowed.' });
  }
  if (req.body?.privacyNoticeAccepted !== true) {
    return res.status(400).json({ message: 'Please accept the live-chat privacy notice.' });
  }

  const locale = typeof req.body?.locale === 'string' && supportedLocales.has(req.body.locale)
    ? req.body.locale
    : 'de-AT';
  const { RESEND_API_KEY, RESEND_FROM_EMAIL, CONTACT_TO_EMAIL } = process.env;
  if (!RESEND_API_KEY || !RESEND_FROM_EMAIL || !CONTACT_TO_EMAIL) {
    console.error('Live chat is missing Resend notification configuration.');
    return res.status(503).json({ message: 'Live chat is temporarily unavailable.' });
  }

  const conversationId = crypto.randomUUID();
  const patientToken = createPatientToken();
  let sql: ReturnType<typeof getDatabase> | undefined;
  let conversationCreated = false;

  try {
    sql = getDatabase();
    await sql`DELETE FROM chat_conversations WHERE created_at < now() - (${CHAT_RETENTION_DAYS} * interval '1 day')`;
    const settings = await sql`SELECT session_secret FROM admin_settings WHERE id = 1 LIMIT 1`;
    const sessionSecret = settings[0]?.session_secret;
    if (typeof sessionSecret !== 'string' || sessionSecret.length < 32) {
      throw new Error('Chat rate limit secret is not configured.');
    }
    const addressHash = crypto
      .createHmac('sha256', sessionSecret)
      .update(getClientAddress(req))
      .digest('hex');
    const createWindow = new Date(Math.floor(Date.now() / (15 * 60 * 1000)) * 15 * 60 * 1000);
    const limits = await sql`
      INSERT INTO chat_rate_limits (scope_key, window_start, request_count, expires_at)
      VALUES (
        ${`create:${addressHash}`},
        ${createWindow},
        1,
        ${new Date(createWindow.getTime() + 24 * 60 * 60 * 1000)}
      )
      ON CONFLICT (scope_key, window_start)
      DO UPDATE SET request_count = chat_rate_limits.request_count + 1
      RETURNING request_count
    `;
    if (Number(limits[0].request_count) > 5) {
      return res.status(429).json({ message: 'Too many chat requests. Please try again later.' });
    }

    await sql`
      INSERT INTO chat_conversations (
        id, access_token_hash, locale, privacy_notice_version, consented_at
      )
      VALUES (
        ${conversationId}, ${hashPatientToken(patientToken)}, ${locale},
        ${CHAT_PRIVACY_NOTICE_VERSION}, now()
      )
    `;
    conversationCreated = true;

    const notification = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: RESEND_FROM_EMAIL,
        to: [CONTACT_TO_EMAIL],
        subject: 'Neue Live-Chat-Anfrage über urologe-khayati.at',
        text: [
          'Eine neue Live-Chat-Anfrage wartet auf eine Antwort.',
          'Die E-Mail enthält keine Chat-Nachrichten oder Patientendaten.',
          `Zum geschützten Team-Postfach: ${SITE_URL}/team-chat`,
          '',
          'Bitte verwenden Sie den Chat nur für organisatorische Fragen, nicht für medizinische Angaben.',
        ].join('\n'),
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!notification.ok) {
      const status = notification.status;
      await sql`DELETE FROM chat_conversations WHERE id = ${conversationId}`;
      conversationCreated = false;
      console.error('Could not send live chat notification. Resend status:', status);
      return res.status(503).json({ message: 'The team could not be notified. Please use the practice contact details.' });
    }

    setPatientChatCookie(res, conversationId, patientToken);
    return res.status(201).json({
      conversationId,
      status: 'open',
      retentionDays: CHAT_RETENTION_DAYS,
    });
  } catch (error) {
    if (conversationCreated) {
      try {
        if (sql) await sql`DELETE FROM chat_conversations WHERE id = ${conversationId}`;
      } catch (cleanupError) {
        console.error('Could not remove chat after notification failure:', cleanupError);
      }
    }
    console.error('Could not start live chat:', error);
    return res.status(503).json({ message: 'Live chat could not be started. Please try again later.' });
  }
}
