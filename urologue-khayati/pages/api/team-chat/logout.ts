import type { NextApiRequest, NextApiResponse } from 'next';
import { isLiveChatEnabled, isSameOriginRequest, setChatHeaders } from '../../../lib/live-chat';
import { clearTeamChatCookie } from '../../../lib/team-chat-auth';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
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
  clearTeamChatCookie(res);
  return res.status(200).json({ ok: true });
}
