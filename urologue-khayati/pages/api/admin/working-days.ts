import type { NextApiRequest, NextApiResponse } from 'next';
import { getDatabase } from '../../../lib/database';
import { isAdminAuthenticated, getSecurityHeaders } from '../../../lib/admin-auth';
import { DEFAULT_WEEKLY_SCHEDULE, parseWeeklySchedule } from '../../../lib/working-hours';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  Object.entries(getSecurityHeaders()).forEach(([key, value]) => {
    res.setHeader(key, value);
  });

  res.setHeader('Cache-Control', 'no-store');
  const sql = getDatabase();

  if (req.method === 'GET') {
    try {
      const rows = await sql`SELECT days FROM working_days WHERE id = 1`;
      const schedule = parseWeeklySchedule(rows[0]?.days) ?? DEFAULT_WEEKLY_SCHEDULE;
      return res.status(200).json({ schedule });
    } catch (error) {
      console.error('Error reading working days from database:', error);
      return res.status(500).json({ message: 'Die Ordinationszeiten konnten nicht geladen werden.' });
    }
  }

  if (req.method === 'POST') {
    if (!(await isAdminAuthenticated(req))) {
      return res.status(401).json({ message: 'Nicht angemeldet.' });
    }

    const schedule = parseWeeklySchedule(req.body?.schedule);
    if (!schedule) return res.status(400).json({ message: 'Ungültige Ordinationszeiten. Bitte prüfen Sie Wochentage und Zeiträume.' });

    try {
      await sql`
        INSERT INTO working_days (id, days)
        VALUES (1, ${JSON.stringify(schedule)}::jsonb)
        ON CONFLICT (id) DO UPDATE SET days = EXCLUDED.days
      `;
      return res.status(200).json({ message: 'Ordinationszeiten wurden gespeichert.', schedule });
    } catch (error) {
      console.error('Error saving working days to database:', error);
      return res.status(500).json({ message: 'Die Ordinationszeiten konnten nicht gespeichert werden.' });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ message: 'Diese Anfragemethode ist nicht zulässig.' });
}
