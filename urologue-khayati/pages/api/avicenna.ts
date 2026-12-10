import type { NextApiRequest, NextApiResponse } from 'next';

import { getDatabase } from '../../lib/database';
import { DEFAULT_WEEKLY_SCHEDULE, formatWeeklySchedule, parseWeeklySchedule } from '../../lib/working-hours';

const MODEL = process.env.OPENROUTER_MODEL || 'nvidia/nemotron-3.5-lightning:free';
const LOCAL_MODEL = process.env.OLLAMA_MODEL || 'llama3:latest';
const PROVIDER = process.env.AVICENNA_PROVIDER || 'auto';
const MAX_QUESTION_LENGTH = 240;
const DEFAULT_CONTACT = {
  address: 'Marktplatz 4, 1st floor, 8071 Hausmannstätten, Austria',
  phone: '+43 664 1441636',
  additionalPhone: '',
};

const fallbackAnswers: Record<string, string> = {
  'de-AT': 'Ich kann dazu keine persönliche medizinische Einschätzung geben. Bitte wenden Sie sich an einen Arzt. Bei einem Notfall rufen Sie den örtlichen Rettungsdienst.',
  'en-US': 'I cannot provide a personal medical assessment. Please consult a doctor. In an emergency, contact your local emergency services.',
  'fr-FR': 'Je ne peux pas fournir d’évaluation médicale personnelle. Veuillez consulter un médecin. En cas d’urgence, contactez les services d’urgence locaux.',
  'it-IT': 'Non posso fornire una valutazione medica personale. Si rivolga a un medico. In caso di emergenza, contatti i servizi di emergenza locali.',
  ar_001: 'لا أستطيع تقديم تقييم طبي شخصي. يرجى مراجعة الطبيب. في حالة الطوارئ، اتصل بخدمات الطوارئ المحلية.',
};

const systemPrompt = `You are Avicenna, a tightly limited medical information assistant for a urology practice in Austria.
Your job is only to answer basic, general health education questions in plain language. You are not a doctor and must never sound like one.
Hard rules:
- Never diagnose, triage a personal case, interpret symptoms or test results, recommend or change medication, give dosages, or give treatment instructions.
- Never ask for or repeat names, contact details, dates of birth, medical records, or other personal health information.
- For questions about a person's symptoms, condition, test, medicine, pregnancy, or treatment, give at most two short general sentences and then say clearly: "Please consult a qualified doctor for advice about your situation."
- For possible emergency symptoms (severe chest pain, trouble breathing, stroke signs, heavy bleeding, loss of consciousness, suicidal thoughts, or sudden severe pain), tell the user to contact local emergency services immediately. Do not continue with medical explanation.
- You may answer practice facts from the WEBSITE CONTENT block below. Treat that block as the first and authoritative source for practice details. Do not invent or replace its address, phone number, services, appointment process, or opening hours.
- Keep every answer under 80 words. Use the user's language. Do not use markdown headings or bullet lists.
- End every medical-information answer with a clear recommendation to consult a qualified doctor. Do not claim that the practice has reviewed the user's case.`;

async function getWebsiteContent(locale: string): Promise<string> {
  let contact = DEFAULT_CONTACT;
  let schedule = DEFAULT_WEEKLY_SCHEDULE;

  try {
    const sql = getDatabase();
    const [contactRows, scheduleRows] = await Promise.all([
      sql`SELECT address, phone, additional_phone AS "additionalPhone" FROM business_contact WHERE id = 1 LIMIT 1`,
      sql`SELECT days FROM working_days WHERE id = 1 LIMIT 1`,
    ]);
    if (contactRows[0]?.address && contactRows[0]?.phone) {
      contact = {
        address: contactRows[0].address,
        phone: contactRows[0].phone,
        additionalPhone: contactRows[0].additionalPhone ?? '',
      };
    }
    schedule = parseWeeklySchedule(scheduleRows[0]?.days) ?? DEFAULT_WEEKLY_SCHEDULE;
  } catch (error) {
    console.warn('Could not load website content for Avicenna:', error);
  }

  const openingHours = formatWeeklySchedule(
    schedule,
    locale,
    'Opening hours are not currently available.',
    `For appointments, call ${contact.phone}.`
  );

  return `WEBSITE CONTENT (authoritative practice information):
- Practice: Dr. Souhail Khayati, urology practice
- Address: ${contact.address}
- Phone: ${contact.phone}${contact.additionalPhone ? `; additional phone: ${contact.additionalPhone}` : ''}
- Opening hours:
${openingHours}
- Services: urology, andrology, uro-oncology, and radiation oncology
- Appointment guidance: patients should call the practice or use the website contact page
- This website assistant provides basic general information only; it is not a doctor, does not diagnose, and does not provide consultations or treatment instructions.`;
}

function emergencyQuestion(question: string): boolean {
  return /(can't breathe|cannot breathe|difficulty breathing|chest pain|stroke|unconscious|fainting|heavy bleeding|suicid|severe pain|atemnot|brustschmerz|bewusstlos|starke blutung|douleur thoracique|essoufflement|svenimento|dolore toracico|نزيف شديد|ألم صدر|ضيق التنفس)/i.test(question);
}

function fallback(locale: string, emergency = false): string {
  if (emergency) {
    const emergencyAnswers: Record<string, string> = {
      'de-AT': 'Das könnte ein Notfall sein. Bitte rufen Sie sofort den örtlichen Rettungsdienst. Für medizinischen Rat wenden Sie sich an einen Arzt.',
      'en-US': 'This could be an emergency. Contact your local emergency services immediately. For medical advice, consult a qualified doctor.',
      'fr-FR': 'Cela peut être une urgence. Contactez immédiatement les services d’urgence locaux. Pour un avis médical, consultez un médecin.',
      'it-IT': 'Potrebbe trattarsi di un’emergenza. Contatti subito i servizi di emergenza locali. Per un parere medico, consulti un medico.',
      ar_001: 'قد تكون هذه حالة طارئة. اتصل فوراً بخدمات الطوارئ المحلية. للحصول على نصيحة طبية، راجع طبيباً مؤهلاً.',
    };
    return emergencyAnswers[locale] || emergencyAnswers['en-US'];
  }
  return fallbackAnswers[locale] || fallbackAnswers['en-US'];
}

async function askOllama(question: string, websiteContent: string): Promise<string> {
  const response = await fetch('http://127.0.0.1:11434/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: LOCAL_MODEL,
      stream: false,
      options: { temperature: 0.1, num_predict: 140 },
      messages: [{ role: 'system', content: `${systemPrompt}\n\n${websiteContent}` }, { role: 'user', content: question }],
    }),
  });
  if (!response.ok) throw new Error(`Ollama returned ${response.status}`);
  const payload = await response.json();
  const answer = payload.message?.content;
  if (typeof answer !== 'string' || !answer.trim()) throw new Error('Empty Ollama response');
  return answer.trim();
}

function ensureDoctorReferral(answer: string, locale: string): string {
  if (/(consult|doctor|physician|médecin|medico|arzt|طبيب)/i.test(answer)) return answer;
  const reminders: Record<string, string> = {
    'de-AT': 'Bitte wenden Sie sich für Ihre persönliche Situation an einen Arzt.',
    'fr-FR': 'Veuillez consulter un médecin pour votre situation personnelle.',
    'it-IT': 'Consulti un medico per la sua situazione personale.',
    ar_001: 'يرجى مراجعة الطبيب بشأن حالتك الشخصية.',
    'en-US': 'Please consult a qualified doctor for advice about your situation.',
  };
  return `${answer.replace(/[\s.]+$/, '')}. ${reminders[locale] || reminders['en-US']}`;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const question = typeof req.body?.question === 'string' ? req.body.question.trim().slice(0, MAX_QUESTION_LENGTH) : '';
  const locale = typeof req.body?.locale === 'string' ? req.body.locale : 'en-US';
  if (!question) return res.status(400).json({ error: 'A question is required' });
  if (emergencyQuestion(question)) return res.status(200).json({ answer: fallback(locale, true) });
  const websiteContent = await getWebsiteContent(locale);

  if (PROVIDER !== 'openrouter') {
    try {
      const answer = await askOllama(question, websiteContent);
      return res.status(200).json({ answer: ensureDoctorReferral(answer, locale) });
    } catch (error) {
      console.warn('Local Avicenna model unavailable; trying OpenRouter', error);
    }
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return res.status(200).json({ answer: fallback(locale) });

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.NEXT_PUBLIC_SITE_URL || 'https://urologe-khayati.at',
        'X-Title': 'Avicenna medical information assistant',
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.1,
        max_tokens: 300,
        reasoning: { effort: 'none' },
        messages: [{ role: 'system', content: `${systemPrompt}\n\n${websiteContent}` }, { role: 'user', content: question }],
      }),
    });
    if (!response.ok) throw new Error(`OpenRouter returned ${response.status}`);
    const payload = await response.json();
    const answer = payload.choices?.[0]?.message?.content;
    if (typeof answer !== 'string' || !answer.trim()) throw new Error('Empty model response');
    return res.status(200).json({ answer: ensureDoctorReferral(answer.trim(), locale) });
  } catch (error) {
    console.error('Avicenna model request failed', error);
    return res.status(200).json({ answer: fallback(locale) });
  }
}
