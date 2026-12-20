import { FormEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import styles from './live-chat.module.css';

type Props = {
  locale: string;
  onBack: () => void;
};

type ChatMessage = {
  id: number;
  sender: 'visitor' | 'team';
  message: string;
  created_at: string;
};

type Copy = {
  title: string;
  intro: string;
  scope: string;
  retention: string;
  emergency: string;
  accept: string;
  start: string;
  back: string;
  placeholder: string;
  send: string;
  sending: string;
  closed: string;
  end: string;
  endConfirm: string;
  ending: string;
  startError: string;
  sendError: string;
  noticeLink: string;
  team: string;
  you: string;
  waiting: string;
};

const translations: Record<string, Copy> = {
  'de-AT': {
    title: 'Mit dem Ordinationsteam chatten',
    intro: 'Ihre Nachrichten werden ausschließlich an das Ordinationsteam gesendet – nicht an Avicenna. Das Team antwortet möglicherweise nicht sofort.',
    scope: 'Bitte verwenden Sie diesen Chat nur für Termine und organisatorische Fragen. Senden Sie keine Symptome, Befunde oder andere medizinische Angaben.',
    retention: 'Der Chat wird bis zu 30 Tage gespeichert. Sie können ihn jederzeit beenden und dadurch sofort löschen.',
    emergency: 'Bei einem Notfall rufen Sie bitte 144.',
    accept: 'Ich habe die Datenschutzhinweise gelesen und möchte den Chat mit dem Ordinationsteam starten.',
    start: 'Team-Chat starten',
    back: 'Zurück zu Avicenna',
    placeholder: 'Nachricht an das Ordinationsteam …',
    send: 'Senden',
    sending: 'Wird gesendet …',
    closed: 'Das Ordinationsteam hat diesen Chat geschlossen.',
    end: 'Chat beenden und löschen',
    endConfirm: 'Chat und alle Nachrichten jetzt endgültig löschen?',
    ending: 'Chat wird gelöscht …',
    startError: 'Der Chat konnte nicht gestartet werden. Bitte versuchen Sie es später oder kontaktieren Sie die Ordination telefonisch.',
    sendError: 'Nachricht konnte nicht gesendet werden. Bitte versuchen Sie es erneut.',
    noticeLink: 'Datenschutzhinweise',
    team: 'Ordinationsteam',
    you: 'Sie',
    waiting: 'Sie können eine Nachricht hinterlassen. Das Team antwortet, sobald es möglich ist.',
  },
  'en-US': {
    title: 'Chat with the practice team',
    intro: 'Your messages go only to the practice team—not to Avicenna. The team may not reply immediately.',
    scope: 'Use this chat only for appointments and administrative questions. Do not send symptoms, test results, or other medical details.',
    retention: 'Chats are stored for up to 30 days. You can end a chat at any time to delete it immediately.',
    emergency: 'In an emergency, call your local emergency number.',
    accept: 'I have read the privacy notice and want to start a chat with the practice team.',
    start: 'Start team chat',
    back: 'Back to Avicenna',
    placeholder: 'Message the practice team …',
    send: 'Send',
    sending: 'Sending …',
    closed: 'The practice team has closed this chat.',
    end: 'End and delete chat',
    endConfirm: 'Permanently delete this chat and all its messages now?',
    ending: 'Deleting chat …',
    startError: 'Could not start chat. Please try again later or call the practice.',
    sendError: 'Could not send your message. Please try again.',
    noticeLink: 'Privacy notice',
    team: 'Practice team',
    you: 'You',
    waiting: 'You can leave a message. The team will reply when available.',
  },
  'fr-FR': {
    title: 'Discuter avec l’équipe du cabinet',
    intro: 'Vos messages sont envoyés uniquement à l’équipe du cabinet, pas à Avicenna. La réponse peut ne pas être immédiate.',
    scope: 'Utilisez ce chat uniquement pour les rendez-vous et les questions administratives. N’envoyez pas de symptômes, résultats d’examens ni autres données médicales.',
    retention: 'Les conversations sont conservées jusqu’à 30 jours. Vous pouvez les terminer à tout moment pour les supprimer immédiatement.',
    emergency: 'En cas d’urgence, appelez le numéro d’urgence local.',
    accept: 'J’ai lu la politique de confidentialité et souhaite démarrer une conversation avec le cabinet.',
    start: 'Démarrer le chat',
    back: 'Retour à Avicenna',
    placeholder: 'Écrire à l’équipe du cabinet…',
    send: 'Envoyer',
    sending: 'Envoi…',
    closed: 'L’équipe du cabinet a fermé cette conversation.',
    end: 'Terminer et supprimer le chat',
    endConfirm: 'Supprimer définitivement cette conversation et tous ses messages ?',
    ending: 'Suppression…',
    startError: 'Impossible de démarrer le chat. Réessayez plus tard ou appelez le cabinet.',
    sendError: 'Impossible d’envoyer le message. Veuillez réessayer.',
    noticeLink: 'Politique de confidentialité',
    team: 'Équipe du cabinet',
    you: 'Vous',
    waiting: 'Vous pouvez laisser un message. L’équipe répondra dès que possible.',
  },
  'it-IT': {
    title: 'Chat con il team dello studio',
    intro: 'I messaggi vengono inviati solo al team dello studio, non ad Avicenna. La risposta potrebbe non essere immediata.',
    scope: 'Usa questa chat solo per appuntamenti e questioni amministrative. Non inviare sintomi, referti o altri dati medici.',
    retention: 'Le chat vengono conservate per un massimo di 30 giorni. Puoi terminarle in qualsiasi momento per eliminarle subito.',
    emergency: 'In caso di emergenza, chiama il numero di emergenza locale.',
    accept: 'Ho letto l’informativa sulla privacy e desidero avviare una chat con il team dello studio.',
    start: 'Avvia chat con il team',
    back: 'Torna ad Avicenna',
    placeholder: 'Scrivi al team dello studio…',
    send: 'Invia',
    sending: 'Invio…',
    closed: 'Il team dello studio ha chiuso questa chat.',
    end: 'Termina ed elimina la chat',
    endConfirm: 'Eliminare definitivamente questa chat e tutti i suoi messaggi?',
    ending: 'Eliminazione…',
    startError: 'Impossibile avviare la chat. Riprova più tardi o chiama lo studio.',
    sendError: 'Impossibile inviare il messaggio. Riprova.',
    noticeLink: 'Informativa sulla privacy',
    team: 'Team dello studio',
    you: 'Tu',
    waiting: 'Puoi lasciare un messaggio. Il team risponderà appena possibile.',
  },
  ar_001: {
    title: 'الدردشة مع فريق العيادة',
    intro: 'تُرسل رسائلك إلى فريق العيادة فقط، وليس إلى Avicenna. قد لا يتمكن الفريق من الرد فورًا.',
    scope: 'استخدم هذه الدردشة للمواعيد والأسئلة الإدارية فقط. لا ترسل الأعراض أو نتائج الفحوصات أو أي معلومات طبية.',
    retention: 'تُحفظ المحادثات لمدة تصل إلى 30 يومًا. يمكنك إنهاؤها في أي وقت لحذفها فورًا.',
    emergency: 'في حالات الطوارئ، اتصل برقم الطوارئ المحلي.',
    accept: 'قرأت إشعار الخصوصية وأرغب في بدء محادثة مع فريق العيادة.',
    start: 'بدء الدردشة مع الفريق',
    back: 'العودة إلى Avicenna',
    placeholder: 'اكتب رسالة إلى فريق العيادة…',
    send: 'إرسال',
    sending: 'جارٍ الإرسال…',
    closed: 'أنهى فريق العيادة هذه المحادثة.',
    end: 'إنهاء الدردشة وحذفها',
    endConfirm: 'هل تريد حذف هذه الدردشة وجميع رسائلها نهائيًا الآن؟',
    ending: 'جارٍ حذف الدردشة…',
    startError: 'تعذر بدء الدردشة. حاول لاحقًا أو اتصل بالعيادة.',
    sendError: 'تعذر إرسال الرسالة. حاول مرة أخرى.',
    noticeLink: 'إشعار الخصوصية',
    team: 'فريق العيادة',
    you: 'أنت',
    waiting: 'يمكنك ترك رسالة وسيرد الفريق عندما يكون متاحًا.',
  },
};

async function responseError(response: Response, fallback: string): Promise<string> {
  try {
    const body = await response.json() as { message?: string };
    return body.message || fallback;
  } catch {
    return fallback;
  }
}

export default function LiveChat({ locale, onBack }: Props) {
  const copy = translations[locale] ?? translations['de-AT'];
  const [accepted, setAccepted] = useState(false);
  const [conversationId, setConversationId] = useState('');
  const [status, setStatus] = useState<'open' | 'closed'>('open');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);
  const [sending, setSending] = useState(false);
  const [ending, setEnding] = useState(false);
  const [lastMessageId, setLastMessageId] = useState(0);
  const messagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedId = window.sessionStorage.getItem('avicennaLiveChatId');
    if (savedId && /^[0-9a-f-]{36}$/i.test(savedId)) setConversationId(savedId);
  }, []);

  useEffect(() => {
    if (!conversationId) return;
    let active = true;
    const poll = async () => {
      try {
        const response = await fetch(
          `/api/chat/${encodeURIComponent(conversationId)}?after=${lastMessageId}`
        );
        if (response.status === 404 || response.status === 401) {
          window.sessionStorage.removeItem('avicennaLiveChatId');
          if (active) {
            setConversationId('');
            setMessages([]);
            setLastMessageId(0);
          }
          return;
        }
        if (!response.ok) throw new Error(await responseError(response, copy.sendError));
        const result = await response.json() as { status: 'open' | 'closed'; messages: ChatMessage[] };
        if (!active) return;
        setStatus(result.status);
        if (result.messages.length) {
          setMessages((current) => {
            const existingIds = new Set(current.map((message) => message.id));
            return [
              ...current,
              ...result.messages.filter((message) => !existingIds.has(message.id)),
            ];
          });
          setLastMessageId((current) => Math.max(current, ...result.messages.map((message) => message.id)));
        }
        setError('');
      } catch (pollError) {
        if (active) setError(pollError instanceof Error ? pollError.message : copy.sendError);
      }
    };

    void poll();
    const timer = window.setInterval(() => { void poll(); }, 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [conversationId, lastMessageId, copy.sendError]);

  useEffect(() => {
    messagesRef.current?.scrollTo({ top: messagesRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const startChat = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!accepted || starting) return;
    setStarting(true);
    setError('');
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locale, privacyNoticeAccepted: true }),
      });
      if (!response.ok) throw new Error(await responseError(response, copy.startError));
      const result = await response.json() as { conversationId: string };
      window.sessionStorage.setItem('avicennaLiveChatId', result.conversationId);
      setConversationId(result.conversationId);
      setStatus('open');
      setMessages([]);
      setLastMessageId(0);
    } catch (startError) {
      setError(startError instanceof Error ? startError.message : copy.startError);
    } finally {
      setStarting(false);
    }
  };

  const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = draft.trim();
    if (!message || !conversationId || sending || status !== 'open') return;
    setSending(true);
    setError('');
    try {
      const response = await fetch(`/api/chat/${encodeURIComponent(conversationId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, clientMessageId: crypto.randomUUID() }),
      });
      if (!response.ok) throw new Error(await responseError(response, copy.sendError));
      const result = await response.json() as { message: ChatMessage };
      setMessages((current) => current.some((item) => item.id === result.message.id)
        ? current
        : [...current, result.message]);
      setLastMessageId((current) => Math.max(current, result.message.id));
      setDraft('');
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : copy.sendError);
    } finally {
      setSending(false);
    }
  };

  const endChat = async () => {
    if (!conversationId || ending || !window.confirm(copy.endConfirm)) return;
    setEnding(true);
    setError('');
    try {
      const response = await fetch(`/api/chat/${encodeURIComponent(conversationId)}`, { method: 'DELETE' });
      if (!response.ok) throw new Error(await responseError(response, copy.sendError));
      window.sessionStorage.removeItem('avicennaLiveChatId');
      setConversationId('');
      setMessages([]);
      setLastMessageId(0);
      setStatus('open');
      setAccepted(false);
    } catch (endError) {
      setError(endError instanceof Error ? endError.message : copy.sendError);
    } finally {
      setEnding(false);
    }
  };

  if (!conversationId) {
    return (
      <div className={styles.panel} dir={locale === 'ar_001' ? 'rtl' : 'ltr'}>
        <div className={styles.info}>
          <p>{copy.intro}</p>
          <p><strong>{copy.scope}</strong></p>
          <p>{copy.retention}</p>
          <p>{copy.emergency}</p>
          <Link href="/kontakt#datenschutz" locale={locale}>{copy.noticeLink}</Link>
        </div>
        <form className={styles.startForm} onSubmit={startChat}>
          <label>
            <input
              type="checkbox"
              checked={accepted}
              onChange={(event) => setAccepted(event.target.checked)}
            />
            <span>{copy.accept}</span>
          </label>
          {error ? <p className={styles.error} role="alert">{error}</p> : null}
          <button type="submit" disabled={!accepted || starting}>
            {starting ? copy.sending : copy.start}
          </button>
          <button type="button" className={styles.secondary} onClick={onBack}>{copy.back}</button>
        </form>
      </div>
    );
  }

  return (
    <div className={styles.panel} dir={locale === 'ar_001' ? 'rtl' : 'ltr'}>
      <p className={styles.waiting}>{copy.waiting}</p>
      <div className={styles.messages} ref={messagesRef} aria-live="polite">
        {messages.map((message) => (
          <article
            key={message.id}
            className={`${styles.message} ${message.sender === 'visitor' ? styles.visitorMessage : ''}`}
          >
            <p>{message.message}</p>
            <time dateTime={message.created_at}>
              {message.sender === 'visitor' ? copy.you : copy.team}
              {' · '}
              {new Date(message.created_at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
            </time>
          </article>
        ))}
        {status === 'closed' ? <p className={styles.closed}>{copy.closed}</p> : null}
      </div>
      {error ? <p className={styles.error} role="alert">{error}</p> : null}
      {status === 'open' ? (
        <form className={styles.messageForm} onSubmit={sendMessage}>
          <label className={styles.visuallyHidden} htmlFor="human-chat-message">{copy.placeholder}</label>
          <input
            id="human-chat-message"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={copy.placeholder}
            maxLength={1000}
            autoComplete="off"
          />
          <button type="submit" disabled={sending || !draft.trim()}>
            {sending ? copy.sending : copy.send}
          </button>
        </form>
      ) : null}
      <div className={styles.footer}>
        <button type="button" className={styles.deleteButton} onClick={() => void endChat()} disabled={ending}>
          {ending ? copy.ending : copy.end}
        </button>
        <button type="button" className={styles.secondary} onClick={onBack}>{copy.back}</button>
      </div>
    </div>
  );
}
