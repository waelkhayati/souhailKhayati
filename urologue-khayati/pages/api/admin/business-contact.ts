import type { NextApiRequest, NextApiResponse } from 'next';
import { getDatabase } from '../../../lib/database';
import { getSecurityHeaders, isAdminAuthenticated } from '../../../lib/admin-auth';

const DEFAULT_BUSINESS_CONTACT = {
  address: 'Marktplatz 4, 1. Stock, 8071 Hausmannstätten, Austria',
  phone: '+43 664 1441636',
  additionalPhone: '',
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  Object.entries(getSecurityHeaders()).forEach(([key, value]) => res.setHeader(key, value));
  res.setHeader('Cache-Control', 'no-store');

  const sql = getDatabase();

  if (req.method === 'GET') {
    try {
      const rows = await sql`SELECT address, phone, additional_phone AS "additionalPhone" FROM business_contact WHERE id = 1 LIMIT 1`;
      const contact = rows[0] ?? DEFAULT_BUSINESS_CONTACT;
      return res.status(200).json({ ...contact, additionalPhone: contact.additionalPhone ?? '' });
    } catch (error) {
      console.error('Error loading business contact settings:', error);
      return res.status(500).json({ message: 'Die Kontaktdaten konnten nicht geladen werden.' });
    }
  }

  if (req.method === 'POST') {
    if (!(await isAdminAuthenticated(req))) {
      return res.status(401).json({ message: 'Nicht angemeldet.' });
    }

    const address = typeof req.body?.address === 'string' ? req.body.address.trim() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const additionalPhone = typeof req.body?.additionalPhone === 'string' ? req.body.additionalPhone.trim() : '';

    if (!address || address.length > 300) {
      return res.status(400).json({ message: 'Bitte geben Sie eine Adresse mit höchstens 300 Zeichen ein.' });
    }
    if (!phone || phone.length > 40 || !/^[\d+().\-\s/]+$/.test(phone)) {
      return res.status(400).json({ message: 'Bitte geben Sie eine gültige Telefonnummer mit höchstens 40 Zeichen ein.' });
    }
    if (additionalPhone && (additionalPhone.length > 40 || !/^[\d+().\-\s/]+$/.test(additionalPhone))) {
      return res.status(400).json({ message: 'Bitte geben Sie eine gültige zusätzliche Telefonnummer mit höchstens 40 Zeichen ein.' });
    }

    try {
      const rows = await sql`
        INSERT INTO business_contact (id, address, phone, additional_phone, updated_at)
        VALUES (1, ${address}, ${phone}, ${additionalPhone || null}, now())
        ON CONFLICT (id) DO UPDATE
        SET address = EXCLUDED.address, phone = EXCLUDED.phone,
          additional_phone = EXCLUDED.additional_phone, updated_at = now()
        RETURNING address, phone, additional_phone AS "additionalPhone"
      `;
      return res.status(200).json({ ...rows[0], additionalPhone: rows[0].additionalPhone ?? '' });
    } catch (error) {
      console.error('Error saving business contact settings:', error);
      return res.status(500).json({ message: 'Die Kontaktdaten konnten nicht gespeichert werden.' });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ message: 'Diese Anfragemethode ist nicht zulässig.' });
}
