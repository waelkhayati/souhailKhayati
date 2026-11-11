import type { GetServerSideProps } from 'next';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import styles from '../../styles/team-chat.module.css';
import {
  getCookieValue,
} from '../../lib/admin-auth';
import { isLiveChatEnabled } from '../../lib/live-chat';
import {
  TEAM_CHAT_COOKIE_NAME,
  getTeamChatSessionSecret,
  validateTeamChatSessionToken,
} from '../../lib/team-chat-auth';

type Conversation = {
  id: string;
  locale: string;
  status: 'open' | 'closed';
  created_at: string;
  last_message_at: string;
  last_message_sender: 'visitor' | 'team' | null;
};

type ChatMessage = {
  id: number;
  sender: 'visitor' | 'team';
  message: string;
  created_at: string;
};

type ApiMessage = { message?: string };

async function getError(response: Response, fallback: string): Promise<string> {
  try {
    const body = await response.json() as ApiMessage;
    return body.message || fallback;
  } catch {
    return fallback;
  }
}

export const getServerSideProps: GetServerSideProps = async ({ req, res }) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Cache-Control', 'no-store');
  if (!isLiveChatEnabled()) return { notFound: true };

  const token = getCookieValue(req.headers.cookie, TEAM_CHAT_COOKIE_NAME);
  if (token) {
    try {
      const valid = validateTeamChatSessionToken(token, await getTeamChatSessionSecret());
      if (valid) return { props: {} };
    } catch (error) {
      console.error('Could not validate team inbox session:', error);
    }
  }

  return {
    redirect: { destination: '/team-chat/login', permanent: false },
  };
};

export default function TeamChatInbox() {
  const router = useRouter();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messageListRef = useRef<HTMLDivElement>(null);
  const selectedIdRef = useRef('');
  const lastMessageId = useRef(0);

  const loadConversations = useCallback(async () => {
    const response = await fetch('/api/team-chat/conversations');
    if (response.status === 401) {
      await router.replace('/team-chat/login');
      return;
    }
    if (!response.ok) throw new Error(await getError(response, 'Postfach konnte nicht geladen werden.'));

    const result = await response.json() as { conversations: Conversation[] };
    setConversations(result.conversations);
    if (!selectedIdRef.current) {
      const firstOpen = result.conversations.find((conversation) => conversation.status === 'open');
      if (firstOpen) {
        selectedIdRef.current = firstOpen.id;
        setSelectedId(firstOpen.id);
      }
    }
  }, [router]);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        await loadConversations();
        if (active) setError('');
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Postfach konnte nicht geladen werden.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void refresh();
    const timer = window.setInterval(() => { void refresh(); }, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [loadConversations]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
    lastMessageId.current = 0;
    setMessages([]);
    if (!selectedId) return;

    let active = true;
    const poll = async () => {
      try {
        const response = await fetch(
          `/api/team-chat/messages/${encodeURIComponent(selectedId)}?after=${lastMessageId.current}`
        );
        if (response.status === 401) {
          await router.replace('/team-chat/login');
          return;
        }
        if (!response.ok) throw new Error(await getError(response, 'Nachrichten konnten nicht geladen werden.'));
        const result = await response.json() as { messages: ChatMessage[] };
        if (!active || selectedIdRef.current !== selectedId) return;
        if (result.messages.length) {
          lastMessageId.current = Math.max(lastMessageId.current, ...result.messages.map((message) => message.id));
          setMessages((current) => {
            const existingIds = new Set(current.map((message) => message.id));
            return [
              ...current,
              ...result.messages.filter((message) => !existingIds.has(message.id)),
            ];
          });
        }
      } catch (pollError) {
        if (active && selectedIdRef.current === selectedId) {
          setError(pollError instanceof Error ? pollError.message : 'Nachrichten konnten nicht geladen werden.');
        }
      }
    };

    void poll();
    const timer = window.setInterval(() => { void poll(); }, 4000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [selectedId, router]);

  useEffect(() => {
    messageListRef.current?.scrollTo({ top: messageListRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const sendReply = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = draft.trim();
    if (!message || !selectedId || sending) return;

    setSending(true);
    setError('');
    const clientMessageId = crypto.randomUUID();
    try {
      const response = await fetch(`/api/team-chat/messages/${encodeURIComponent(selectedId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, clientMessageId }),
      });
      if (response.status === 401) {
        await router.replace('/team-chat/login');
        return;
      }
      if (!response.ok) throw new Error(await getError(response, 'Antwort konnte nicht gesendet werden.'));
      const result = await response.json() as { message: ChatMessage };
      lastMessageId.current = Math.max(lastMessageId.current, result.message.id);
      setMessages((current) => current.some((item) => item.id === result.message.id)
        ? current
        : [...current, result.message]);
      setDraft('');
      await loadConversations();
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : 'Antwort konnte nicht gesendet werden.');
    } finally {
      setSending(false);
    }
  };

  const closeConversation = async () => {
    if (!selectedId) return;
    try {
      const response = await fetch('/api/team-chat/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId: selectedId }),
      });
      if (response.status === 401) {
        await router.replace('/team-chat/login');
        return;
      }
      if (!response.ok) throw new Error(await getError(response, 'Chat konnte nicht geschlossen werden.'));
      const closedId = selectedId;
      selectedIdRef.current = '';
      setSelectedId('');
      setConversations((current) => current.map((conversation) =>
        conversation.id === closedId ? { ...conversation, status: 'closed' } : conversation
      ));
      setMessages([]);
      setError('');
      await loadConversations();
    } catch (closeError) {
      setError(closeError instanceof Error ? closeError.message : 'Chat konnte nicht geschlossen werden.');
    }
  };

  const signOut = async () => {
    await fetch('/api/team-chat/logout', { method: 'POST' });
    await router.replace('/team-chat/login');
  };

  const selected = conversations.find((conversation) => conversation.id === selectedId);

  return (
    <main className={styles.page}>
      <header className={styles.topbar}>
        <div>
          <h1>Live-Chat der Ordination</h1>
          <p>Patientennachrichten · organisatorische Fragen</p>
        </div>
        <button type="button" className={styles.signOut} onClick={() => void signOut()}>
          Abmelden
        </button>
      </header>

      <div className={styles.layout}>
        <aside className={styles.conversationList} aria-label="Gespräche">
          <h2>Posteingang</h2>
          {loading && conversations.length === 0 ? <p>Lädt …</p> : null}
          {!loading && conversations.length === 0 ? <p>Keine Chats vorhanden.</p> : null}
          {conversations.map((conversation) => (
            <button
              type="button"
              key={conversation.id}
              className={`${styles.conversation} ${selectedId === conversation.id ? styles.selected : ''}`}
              onClick={() => setSelectedId(conversation.id)}
            >
              <span className={styles.conversationTitle}>
                <span>Chat · {conversation.locale}</span>
                <span className={conversation.status === 'open' ? styles.openBadge : styles.closedBadge}>
                  {conversation.status === 'open' ? 'Offen' : 'Geschlossen'}
                </span>
              </span>
              <small>
                {conversation.last_message_sender === 'visitor' ? 'Neue Nachricht · ' : ''}
                {new Date(conversation.last_message_at).toLocaleString('de-AT')}
              </small>
            </button>
          ))}
        </aside>

        <section className={styles.thread} aria-label="Chatverlauf">
          {!selected ? (
            <div className={styles.emptyState}>Wählen Sie einen Chat aus, um den Verlauf zu sehen.</div>
          ) : (
            <>
              <div className={styles.threadHeader}>
                <div>
                  <h2>Patienten-Chat</h2>
                  <p>Eröffnet {new Date(selected.created_at).toLocaleString('de-AT')}</p>
                </div>
                {selected.status === 'open' ? (
                  <button type="button" className={styles.closeChat} onClick={() => void closeConversation()}>
                    Chat schließen
                  </button>
                ) : null}
              </div>
              <div className={styles.messages} ref={messageListRef} aria-live="polite">
                {messages.map((message) => (
                  <article
                    key={message.id}
                    className={`${styles.message} ${message.sender === 'team' ? styles.teamMessage : ''}`}
                  >
                    <p>{message.message}</p>
                    <time dateTime={message.created_at}>
                      {message.sender === 'team' ? 'Ordination · ' : 'Patient · '}
                      {new Date(message.created_at).toLocaleString('de-AT')}
                    </time>
                  </article>
                ))}
                {messages.length === 0 ? <p className={styles.noMessages}>Noch keine Nachrichten.</p> : null}
              </div>
              {selected.status === 'open' ? (
                <form className={styles.replyForm} onSubmit={sendReply}>
                  <label className={styles.srOnly} htmlFor="team-chat-reply">Antwort</label>
                  <textarea
                    id="team-chat-reply"
                    maxLength={1000}
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder="Antwort schreiben …"
                    required
                  />
                  <button type="submit" disabled={sending || !draft.trim()}>
                    {sending ? 'Wird gesendet …' : 'Antwort senden'}
                  </button>
                </form>
              ) : null}
            </>
          )}
          {error ? <p className={styles.error} role="alert">{error}</p> : null}
        </section>
      </div>
      <p className={styles.retentionNote}>Chats werden nach 30 Tagen automatisch gelöscht. Medizinische Fragen bitte telefonisch klären.</p>
    </main>
  );
}
