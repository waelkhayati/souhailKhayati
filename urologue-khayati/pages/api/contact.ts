import type { NextApiRequest, NextApiResponse } from 'next';

type ContactRequest = {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  message?: unknown;
  captchaToken?: unknown;
};

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '16kb',
    },
  },
};

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };

    return entities[character];
  });
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ message: 'Method not allowed.' });
  }

  const body = req.body as ContactRequest | undefined;
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  const phone = typeof body?.phone === 'string' ? body.phone.trim() : '';
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  const captchaToken = typeof body?.captchaToken === 'string' ? body.captchaToken : '';

  if (
    !name || name.length > 100 ||
    !isValidEmail(email) || email.length > 254 ||
    !phone || phone.length > 40 ||
    !message || message.length > 5000 ||
    !captchaToken || captchaToken.length > 4096
  ) {
    return res.status(400).json({ message: 'Please check the submitted form fields.' });
  }

  const { EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY, EMAILJS_FROM_EMAIL, CONTACT_TO_EMAIL, RECAPTCHA_SECRET_KEY } = process.env;
  const emailJsServiceId = EMAILJS_SERVICE_ID || 'service_qskou9m';
  const emailJsTemplateId = EMAILJS_TEMPLATE_ID || 'template_zcmubp9';
  const emailJsPublicKey = EMAILJS_PUBLIC_KEY || 'Koqy_BPWTmF59J1Y_';
  const emailJsFromEmail = EMAILJS_FROM_EMAIL || 'urologekhayati@gmail.com';
  const contactToEmail = CONTACT_TO_EMAIL || 'ordination@urologe-khayati.at';

  if (!RECAPTCHA_SECRET_KEY) {
    console.error('Contact form is missing reCAPTCHA server configuration.');
    return res.status(503).json({ message: 'Contact form is not configured.' });
  }

  try {
    const captchaResponse = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        secret: RECAPTCHA_SECRET_KEY,
        response: captchaToken,
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!captchaResponse.ok) {
      console.error('CAPTCHA verification endpoint returned status:', captchaResponse.status);
      return res.status(502).json({ message: 'Could not verify CAPTCHA.' });
    }

    const captchaResult: { success?: boolean } = await captchaResponse.json();
    if (!captchaResult.success) {
      return res.status(400).json({ message: 'CAPTCHA verification failed.' });
    }

    // EmailJS delivery runs in the browser via @emailjs/browser. This route only verifies CAPTCHA.
    return res.status(200).json({ message: 'CAPTCHA verified.' });

    const emailJsResponse = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        service_id: emailJsServiceId,
        template_id: emailJsTemplateId,
        user_id: emailJsPublicKey,
        template_params: {
          name,
          email,
          from_email: emailJsFromEmail,
          reply_to: email,
          phone,
          message,
          to_email: contactToEmail,
        },
        /*
        from: contactToEmail,
        to: [contactToEmail],
        reply_to: email,
        subject: 'Neue Kontaktanfrage über urologe-khayati.at',
        text: [
          'Neue Kontaktanfrage',
          '',
          `Name: ${name}`,
          `E-Mail: ${email}`,
          `Telefon: ${phone}`,
          '',
          'Nachricht:',
          message,
        ].join('\n'),
        html: `
          <!doctype html>
          <html lang="de">
            <body style="margin:0;padding:24px;background-color:#f5f8fb;font-family:Arial,Helvetica,sans-serif;color:#20313a;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #d8e4ec;border-radius:12px;overflow:hidden;">
                <tr>
                  <td style="padding:24px 28px;background:#65abdc;color:#ffffff;">
                    <div style="font-size:13px;font-weight:700;letter-spacing:1px;">UROLOGE KHAYATI</div>
                    <h1 style="margin:8px 0 0;font-size:22px;line-height:1.3;">Neue Kontaktanfrage</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding:24px 28px;">
                    <p style="margin:0 0 20px;color:#53636b;line-height:1.6;">Eine neue Nachricht wurde über das Kontaktformular der Website gesendet.</p>
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
                      <tr>
                        <td style="padding:10px 0;border-bottom:1px solid #edf4f8;color:#53636b;font-size:13px;width:110px;">Name</td>
                        <td style="padding:10px 0;border-bottom:1px solid #edf4f8;font-size:14px;font-weight:600;">${escapeHtml(name)}</td>
                      </tr>
                      <tr>
                        <td style="padding:10px 0;border-bottom:1px solid #edf4f8;color:#53636b;font-size:13px;">E-Mail</td>
                        <td style="padding:10px 0;border-bottom:1px solid #edf4f8;font-size:14px;">${escapeHtml(email)}</td>
                      </tr>
                      <tr>
                        <td style="padding:10px 0;border-bottom:1px solid #edf4f8;color:#53636b;font-size:13px;">Telefon</td>
                        <td style="padding:10px 0;border-bottom:1px solid #edf4f8;font-size:14px;">${escapeHtml(phone)}</td>
                      </tr>
                    </table>
                    <h2 style="margin:24px 0 10px;font-size:15px;">Nachricht</h2>
                    <div style="padding:16px;background:#edf4f8;border-radius:8px;font-size:14px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere;">${escapeHtml(message)}</div>
                    <p style="margin:20px 0 0;color:#71818a;font-size:12px;line-height:1.6;">Sie können direkt auf diese E-Mail antworten, um der absendenden Person zu schreiben.</p>
                  </td>
                </tr>
              </table>
            </body>
          </html>
        `,
        */
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!emailJsResponse.ok) {
      const providerError = await emailJsResponse.text();
      console.error('EmailJS rejected contact email:', {
        status: emailJsResponse.status,
        response: providerError.slice(0, 1000),
      });
      return res.status(502).json({ message: 'The email provider could not deliver the message.' });
    }

    return res.status(200).json({ message: 'Message sent.' });
  } catch (error) {
    console.error('Contact email delivery failed:', error);
    return res.status(502).json({ message: 'The contact message could not be delivered.' });
  }
}
