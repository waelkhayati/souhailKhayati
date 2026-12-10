import { FormEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { LanguageContext } from '../pages/_app';
import styles from './clinic-assistant.module.css';
import React from 'react';

type Topic = 'appointment' | 'location' | 'hours' | 'services' | 'medical' | 'greeting' | 'thanks' | 'unknown';
type ChatMessage = { id: number; sender: 'visitor' | 'assistant'; text: string; topic?: Topic };

const assistantCopy = {
  'de-AT': {
    title: 'Avicenna',
    open: 'Avicenna öffnen',
    close: 'Assistent schließen',
    welcome: 'Hallo! Ich bin Avicenna und helfe Ihnen mit Informationen zur Ordination.',
    privacy: 'Bitte geben Sie hier keine persönlichen oder medizinischen Daten ein. Ihre Frage wird zur Antwortgenerierung an einen externen KI-Dienst gesendet. Bitte konsultieren Sie immer einen Arzt.',
    consent: 'Ich habe verstanden, dass meine Frage an einen externen KI-Dienst übermittelt wird, und stimme der Verarbeitung zu.',
    placeholder: 'Ihre Frage …',
    send: 'Senden',
    topics: [
      { topic: 'appointment' as Topic, label: 'Termin vereinbaren' },
      { topic: 'location' as Topic, label: 'Adresse' },
      { topic: 'hours' as Topic, label: 'Öffnungszeiten' },
      { topic: 'services' as Topic, label: 'Leistungen' },
    ],
    answers: {
      appointment: 'Für eine Terminvereinbarung rufen Sie bitte unter +43 664 1441636 an. Sie können uns auch über das Kontaktformular schreiben.',
      location: 'Die Ordination befindet sich am Marktplatz 4, 1. Stock, 8071 Hausmannstätten, Österreich.',
      hours: 'Die Ordinationszeiten können sich ändern. Bitte rufen Sie unter +43 664 1441636 an, um die aktuellen Zeiten zu erfragen.',
      services: 'Die Ordination informiert über Leistungen in Urologie, Andrologie, Uroonkologie und Radioonkologie. Details finden Sie auf der Leistungsseite.',
      medical: 'Ich kann keine Symptome beurteilen, Diagnosen stellen oder Behandlungen empfehlen. Bitte wenden Sie sich mit medizinischen Fragen direkt an die Ordination. Bei einem Notfall kontaktieren Sie bitte den örtlichen Rettungsdienst.',
      greeting: 'Hallo! Schön, dass Sie da sind. Ich kann Ihnen bei Fragen zu Terminen, Adresse, Öffnungszeiten und Leistungen helfen.',
      thanks: 'Gern geschehen! Wenn Sie noch Fragen zu Terminen, Adresse, Öffnungszeiten oder Leistungen haben, helfe ich gerne weiter.',
      unknown: 'Das habe ich nicht ganz verstanden. Ich kann Ihnen bei Terminen, Adresse, Öffnungszeiten oder Leistungen helfen. Bitte wählen Sie ein Thema oder formulieren Sie Ihre Frage anders.',
    },
    contact: 'Kontaktseite',
    servicesLink: 'Leistungen ansehen',
    call: 'Jetzt anrufen',
  },
  'en-US': {
    title: 'Avicenna',
    open: 'Open Avicenna',
    close: 'Close assistant',
    welcome: 'Hello! I’m Avicenna, and I can help with information about the practice.',
    privacy: 'Please do not enter personal or medical details. Your question is sent to an external AI service to generate a basic answer. Always consult a doctor.',
    consent: 'I understand that my question will be sent to an external AI service and consent to this processing.',
    placeholder: 'Ask a question …',
    send: 'Send',
    topics: [
      { topic: 'appointment' as Topic, label: 'Book an appointment' },
      { topic: 'location' as Topic, label: 'Address' },
      { topic: 'hours' as Topic, label: 'Opening hours' },
      { topic: 'services' as Topic, label: 'Services' },
    ],
    answers: {
      appointment: 'To arrange an appointment, please call +43 664 1441636. You can also write to us using the contact form.',
      location: 'The practice is at Marktplatz 4, 1st floor, 8071 Hausmannstätten, Austria.',
      hours: 'Practice hours may change. Please call +43 664 1441636 to confirm the current hours.',
      services: 'The practice provides information about urology, andrology, uro-oncology, and radiation oncology services. See the services page for details.',
      medical: 'I cannot assess symptoms, diagnose conditions, or recommend treatment. Please contact the practice directly with medical questions. In an emergency, contact your local emergency services.',
      greeting: 'Hello! It’s nice to meet you. I can help with questions about appointments, the address, opening hours, and services.',
      thanks: 'You’re welcome! I’m happy to help with appointments, the address, opening hours, or services.',
      unknown: 'I didn’t quite understand that. I can help with appointments, the address, opening hours, or services. Choose a topic or try rephrasing your question.',
    },
    contact: 'Contact page',
    servicesLink: 'View services',
    call: 'Call now',
  },
  'fr-FR': {
    title: 'Avicenna',
    open: 'Ouvrir Avicenna',
    close: 'Fermer l’assistant',
    welcome: 'Bonjour ! Je suis Avicenna et je peux vous renseigner sur le cabinet.',
    privacy: 'Veuillez ne pas saisir de données personnelles ou médicales. Votre question est envoyée à un service d’IA externe pour générer une réponse simple. Consultez toujours un médecin.',
    consent: 'Je comprends que ma question sera envoyée à un service d’IA externe et j’accepte ce traitement.',
    placeholder: 'Votre question…',
    send: 'Envoyer',
    topics: [
      { topic: 'appointment' as Topic, label: 'Prendre rendez-vous' },
      { topic: 'location' as Topic, label: 'Adresse' },
      { topic: 'hours' as Topic, label: 'Horaires' },
      { topic: 'services' as Topic, label: 'Services' },
    ],
    answers: {
      appointment: 'Pour prendre rendez-vous, appelez le +43 664 1441636. Vous pouvez également nous écrire via le formulaire de contact.',
      location: 'Le cabinet se trouve Marktplatz 4, 1er étage, 8071 Hausmannstätten, Autriche.',
      hours: 'Les horaires peuvent changer. Appelez le +43 664 1441636 pour connaître les horaires actuels.',
      services: 'Le cabinet propose des informations sur l’urologie, l’andrologie, l’uro-oncologie et la radio-oncologie. Consultez la page des services pour en savoir plus.',
      medical: 'Je ne peux pas évaluer des symptômes, établir un diagnostic ou recommander un traitement. Pour toute question médicale, contactez directement le cabinet. En cas d’urgence, contactez les services d’urgence locaux.',
      greeting: 'Bonjour ! Ravi de vous accueillir. Je peux vous renseigner sur les rendez-vous, l’adresse, les horaires et les services.',
      thanks: 'Avec plaisir ! Je peux aussi vous renseigner sur les rendez-vous, l’adresse, les horaires ou les services.',
      unknown: 'Je n’ai pas bien compris. Je peux vous aider pour les rendez-vous, l’adresse, les horaires ou les services. Choisissez un sujet ou reformulez votre question.',
    },
    contact: 'Page de contact',
    servicesLink: 'Voir les services',
    call: 'Appeler',
  },
  'it-IT': {
    title: 'Avicenna',
    open: 'Apri Avicenna',
    close: 'Chiudi l’assistente',
    welcome: 'Ciao! Sono Avicenna e posso aiutarti con informazioni sullo studio.',
    privacy: 'Non inserire dati personali o medici. La domanda viene inviata a un servizio di IA esterno per generare una risposta di base. Consultare sempre un medico.',
    consent: 'Comprendo che la mia domanda sarà inviata a un servizio di IA esterno e acconsento a questo trattamento.',
    placeholder: 'Scrivi una domanda…',
    send: 'Invia',
    topics: [
      { topic: 'appointment' as Topic, label: 'Prenotare una visita' },
      { topic: 'location' as Topic, label: 'Indirizzo' },
      { topic: 'hours' as Topic, label: 'Orari' },
      { topic: 'services' as Topic, label: 'Prestazioni' },
    ],
    answers: {
      appointment: 'Per fissare un appuntamento, chiama il numero +43 664 1441636. Puoi anche scriverci tramite il modulo di contatto.',
      location: 'Lo studio si trova in Marktplatz 4, 1° piano, 8071 Hausmannstätten, Austria.',
      hours: 'Gli orari possono variare. Chiama il numero +43 664 1441636 per confermare gli orari aggiornati.',
      services: 'Lo studio fornisce informazioni sui servizi di urologia, andrologia, uro-oncologia e radio-oncologia. Consulta la pagina delle prestazioni per i dettagli.',
      medical: 'Non posso valutare sintomi, formulare diagnosi o consigliare trattamenti. Per domande mediche contatta direttamente lo studio. In caso di emergenza, contatta i servizi di emergenza locali.',
      greeting: 'Ciao! È un piacere aiutarti. Posso rispondere a domande su appuntamenti, indirizzo, orari e prestazioni.',
      thanks: 'Prego! Posso aiutarti anche con appuntamenti, indirizzo, orari o prestazioni.',
      unknown: 'Non ho capito bene. Posso aiutarti con appuntamenti, indirizzo, orari o prestazioni. Scegli un argomento o prova a riformulare la domanda.',
    },
    contact: 'Pagina dei contatti',
    servicesLink: 'Scopri le prestazioni',
    call: 'Chiama ora',
  },
  ar_001: {
    title: 'Avicenna',
    open: 'افتح Avicenna',
    close: 'أغلق المساعد',
    welcome: 'مرحباً! أنا Avicenna ويمكنني مساعدتك بمعلومات عن العيادة.',
    privacy: 'يرجى عدم إدخال معلومات شخصية أو طبية. يتم إرسال سؤالك إلى خدمة خارجية للذكاء الاصطناعي لإنشاء إجابة أساسية. استشر الطبيب دائماً.',
    consent: 'أفهم أن سؤالي سيُرسل إلى خدمة خارجية للذكاء الاصطناعي وأوافق على هذه المعالجة.',
    placeholder: 'اكتب سؤالك…',
    send: 'إرسال',
    topics: [
      { topic: 'appointment' as Topic, label: 'حجز موعد' },
      { topic: 'location' as Topic, label: 'العنوان' },
      { topic: 'hours' as Topic, label: 'ساعات العمل' },
      { topic: 'services' as Topic, label: 'الخدمات' },
    ],
    answers: {
      appointment: 'لحجز موعد، يرجى الاتصال على الرقم +43 664 1441636. ويمكنكم أيضاً مراسلتنا عبر نموذج الاتصال.',
      location: 'تقع العيادة في Marktplatz 4، الطابق الأول، 8071 Hausmannstätten، النمسا.',
      hours: 'قد تتغير ساعات العمل. يرجى الاتصال على الرقم +43 664 1441636 للاستفسار عن الأوقات الحالية.',
      services: 'تتوفر معلومات عن خدمات المسالك البولية وأمراض الذكورة وأورام المسالك البولية والعلاج الإشعاعي. راجعوا صفحة الخدمات للتفاصيل.',
      medical: 'لا أستطيع تقييم الأعراض أو تشخيص الحالات أو اقتراح العلاج. يرجى التواصل مباشرة مع العيادة للأسئلة الطبية. في حالات الطوارئ، اتصلوا بخدمات الطوارئ المحلية.',
      greeting: 'مرحباً! يسعدني مساعدتك. يمكنني الإجابة عن أسئلة المواعيد والعنوان وساعات العمل والخدمات.',
      thanks: 'على الرحب والسعة! يمكنني أيضاً مساعدتك بشأن المواعيد أو العنوان أو ساعات العمل أو الخدمات.',
      unknown: 'لم أفهم سؤالك تماماً. يمكنني المساعدة بشأن المواعيد أو العنوان أو ساعات العمل أو الخدمات. اختر موضوعاً أو أعد صياغة السؤال.',
    },
    contact: 'صفحة الاتصال',
    servicesLink: 'عرض الخدمات',
    call: 'اتصل الآن',
  },
} as const;

const keywords: Record<Topic, string[]> = {
  appointment: ['termin', 'appointment', 'rendez-vous', 'rendez vous', 'appuntament', ' موعد', 'موعد', 'حجز', 'book'],
  location: ['adresse', 'address', 'indirizzo', 'standort', 'location', 'wo', 'where', 'عنوان', 'موقع', 'وين'],
  hours: ['öffnungszeit', 'öffnungszeiten', 'opening hour', 'opening time', 'horaire', 'horaires', 'orari', 'hours', 'zeiten', 'ساعات', 'متى', 'وقت الدوام'],
  services: ['leistung', 'leistungen', 'service', 'services', 'servizi', 'prestazione', 'prestazioni', 'prestation', 'prestations', 'urologie', 'urology', 'andrologie', 'andrology', 'radiologie', 'الخدمات', 'المسالك', 'ذكورة', 'أورام'],
  medical: ['symptom', 'schmerz', 'schmerzen', 'blut', 'diagnose', 'medikament', 'behandlung', 'symptôme', 'douleur', 'diagnostic', 'sintomo', 'dolore', 'diagnosi', 'ألم', 'اعراض', 'أعراض', 'دواء', 'تشخيص', 'علاج'],
  greeting: [],
  thanks: [],
  unknown: [],
};

function normalizeText(value: string): string {
  return value
    .toLocaleLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u064B-\u065F\u0670]/g, '')
    .replace(/[’']/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function editDistanceWithin(left: string, right: string, limit: number): boolean {
  if (Math.abs(left.length - right.length) > limit) return false;

  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    const current = [leftIndex];
    let rowMinimum = leftIndex;

    for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
      const cost = left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1;
      const distance = Math.min(
        previous[rightIndex] + 1,
        current[rightIndex - 1] + 1,
        previous[rightIndex - 1] + cost
      );
      current[rightIndex] = distance;
      rowMinimum = Math.min(rowMinimum, distance);
    }

    if (rowMinimum > limit) return false;
    previous = current;
  }
  return previous[right.length] <= limit;
}

function matchesKeyword(question: string, keyword: string): boolean {
  const normalizedKeyword = normalizeText(keyword);
  if (!normalizedKeyword) return false;
  if (question.includes(normalizedKeyword)) return true;
  if (normalizedKeyword.includes(' ')) return false;

  const words = question.split(' ');
  return words.some((word) => {
    if (word === normalizedKeyword) return true;
    if (word.length < 4 || normalizedKeyword.length < 4) return false;
    const allowedDistance = normalizedKeyword.length >= 8 ? 2 : 1;
    return editDistanceWithin(word, normalizedKeyword, allowedDistance);
  });
}

function getTopic(question: string): Topic {
  const normalized = normalizeText(question);
  if (!normalized) return 'unknown';

  const topicOrder: Topic[] = ['medical', 'appointment', 'location', 'hours', 'services'];
  const matchedTopic = topicOrder.find((topic) =>
    keywords[topic].some((keyword) => matchesKeyword(normalized, keyword))
  );
  if (matchedTopic) return matchedTopic;

  const words = normalized.split(' ');
  const greetings = ['hello', 'helo', 'hi', 'hey', 'hallo', 'guten tag', 'guten morgen', 'bonjour', 'salut', 'ciao', 'buongiorno', 'مرحبا', 'مرحباً', 'السلام عليكم'];
  if (greetings.some((greeting) => {
    const normalizedGreeting = normalizeText(greeting);
    return normalized.includes(normalizedGreeting) ||
      (!normalizedGreeting.includes(' ') && normalizedGreeting.length >= 4 &&
        words.some((word) => editDistanceWithin(word, normalizedGreeting, 1)));
  })) return 'greeting';

  const thanks = ['thanks', 'thank you', 'danke', 'dankeschön', 'merci', 'grazie', 'شكرا', 'شكراً'];
  if (thanks.some((phrase) => normalized.includes(normalizeText(phrase)))) return 'thanks';

  return 'unknown';
}

export default function ClinicAssistant() {
  const { locale } = React.useContext(LanguageContext);
  const copy = assistantCopy[locale] ?? assistantCopy['de-AT'];
  const isArabic = locale === 'ar_001';
  const [isOpen, setIsOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [announcement, setAnnouncement] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [hasConsent, setHasConsent] = useState(false);
  const nextId = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuestion('');
    setMessages([]);
    setAnnouncement('');
    setHasConsent(false);
  }, [locale]);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    messagesRef.current?.scrollTo({ top: messagesRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const submitQuestion = async (value: string) => {
    const text = value.trim();
    if (!text || isLoading || !hasConsent) return;

    const topic = getTopic(text);
    setMessages((current) => [...current, { id: nextId.current++, sender: 'visitor', text }]);
    setQuestion('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/avicenna', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: text, locale }),
      });
      const data = await response.json();
      const reply = typeof data.answer === 'string' && data.answer.trim() ? data.answer : copy.answers[topic];
      setMessages((current) => [...current, { id: nextId.current++, sender: 'assistant', text: reply, topic }]);
      setAnnouncement(reply);
    } catch {
      const reply = copy.answers[topic];
      setMessages((current) => [...current, { id: nextId.current++, sender: 'assistant', text: reply, topic }]);
      setAnnouncement(reply);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitQuestion(question);
  };

  return (
    <div className={`${styles.widget} ${isArabic ? styles.rtl : ''}`} dir={isArabic ? 'rtl' : 'ltr'}>
      {isOpen ? (
        <section className={styles.panel} role="dialog" aria-modal="false" aria-labelledby="clinic-assistant-title">
          <header className={styles.header}>
            <div className={styles.headerText}>
              <span className={styles.statusDot} aria-hidden="true" />
              <h2 id="clinic-assistant-title">{copy.title}</h2>
            </div>
            <button type="button" className={styles.closeButton} onClick={() => setIsOpen(false)} aria-label={copy.close}>
              ×
            </button>
          </header>

          <div className={styles.messages} ref={messagesRef} aria-live="polite">
            <p className={`${styles.message} ${styles.assistantMessage}`}>{copy.welcome}</p>
            {messages.map((message) => (
              <div
                key={message.id}
                className={`${styles.message} ${
                  message.sender === 'visitor' ? styles.visitorMessage : styles.assistantMessage
                }`}
              >
                <p>{message.text}</p>
                {message.sender === 'assistant' && message.topic === 'appointment' && (
                  <>
                    <a href="tel:+436641441636" className={styles.answerLink}>{copy.call}</a>
                    <Link href="/kontakt" locale={locale} className={styles.answerLink}>
                      {copy.contact}
                    </Link>
                  </>
                )}
                {message.sender === 'assistant' && message.topic === 'hours' && (
                  <a href="tel:+436641441636" className={styles.answerLink}>{copy.call}</a>
                )}
                {message.sender === 'assistant' && message.topic === 'services' && (
                  <Link href="/leistungen" locale={locale} className={styles.answerLink}>
                    {copy.servicesLink}
                  </Link>
                )}
                {message.sender === 'assistant' && message.topic === 'unknown' && (
                  <Link href="/kontakt" locale={locale} className={styles.answerLink}>
                    {copy.contact}
                  </Link>
                )}
              </div>
            ))}
            {isLoading && <p className={`${styles.message} ${styles.assistantMessage}`} aria-label="Loading">…</p>}
            {!isLoading && (messages.length === 0 || ['greeting', 'unknown'].includes(messages[messages.length - 1]?.topic ?? '')) && (
              <div className={styles.quickQuestions}>
                {copy.topics.map(({ topic, label }) => (
                  <button key={topic} type="button" onClick={() => submitQuestion(label)}>
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <p className={styles.privacyNote}>{copy.privacy}</p>
          <label className={styles.privacyNote}>
            <input type="checkbox" checked={hasConsent} onChange={(event) => setHasConsent(event.target.checked)} />{' '}
            {copy.consent}
          </label>
          <form className={styles.form} onSubmit={handleSubmit}>
            <label className={styles.visuallyHidden} htmlFor="clinic-assistant-question">
              {copy.placeholder}
            </label>
            <input
              ref={inputRef}
              id="clinic-assistant-question"
              type="text"
              maxLength={240}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder={copy.placeholder}
              autoComplete="off"
            />
            <button type="submit" disabled={!question.trim() || isLoading || !hasConsent}>{isLoading ? '…' : copy.send}</button>
          </form>
          <span className={styles.visuallyHidden} role="status">{announcement}</span>
        </section>
      ) : null}

      <button
        type="button"
        className={styles.launcher}
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-label={isOpen ? copy.close : copy.open}
      >
        {isOpen ? <span aria-hidden="true">×</span> : <><span className={styles.chatIcon} aria-hidden="true">✦</span><span>{copy.title}</span></>}
      </button>
    </div>
  );
}
