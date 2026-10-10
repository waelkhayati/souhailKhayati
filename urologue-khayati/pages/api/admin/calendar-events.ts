import type { NextApiRequest, NextApiResponse } from 'next';
import { getDatabase } from '../../../lib/database';
import { isAdminAuthenticated, getSecurityHeaders } from '../../../lib/admin-auth';

export interface CalendarEvent {
  date: string;
  message: string;
  createdAt: number;
}

type CalendarEventRow = {
  date: string;
  message: string;
  created_at: string | number;
};

type CalendarEventsMap = Record<string, CalendarEvent>;

function toCalendarEvent(row: CalendarEventRow): CalendarEvent {
  return { date: row.date, message: row.message, createdAt: Number(row.created_at) };
}

function isValidDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  Object.entries(getSecurityHeaders()).forEach(([key, value]) => {
    res.setHeader(key, value);
  });

  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    try {
      const sql = getDatabase();
      const rows = (await sql`SELECT date::text AS date, message, created_at FROM calendar_events ORDER BY date`) as CalendarEventRow[];
      const events = rows.reduce<CalendarEventsMap>((map, row) => {
        map[row.date] = toCalendarEvent(row);
        return map;
      }, {});
      return res.status(200).json({ events });
    } catch (error) {
      console.error('Error reading calendar events from database:', error);
      return res.status(500).json({ message: 'Failed to load calendar events' });
    }
  }

  // Admin-only methods below
  if (!(await isAdminAuthenticated(req))) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const sql = getDatabase();

  if (req.method === 'POST') {
    const { date, message } = req.body ?? {};

    if (typeof date !== 'string' || !isValidDate(date) || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ message: 'A valid date and non-empty message are required.' });
    }

    try {
      const rows = (await sql`
        INSERT INTO calendar_events (date, message, created_at)
        VALUES (${date}::date, ${message.trim()}, ${Date.now()})
        ON CONFLICT (date) DO UPDATE
        SET message = EXCLUDED.message, created_at = EXCLUDED.created_at
        RETURNING date::text AS date, message, created_at
      `) as CalendarEventRow[];
      return res.status(200).json({ message: 'Event saved successfully', event: toCalendarEvent(rows[0]) });
    } catch (error) {
      console.error('Error saving calendar event to database:', error);
      return res.status(500).json({ message: 'Failed to save event' });
    }
  }

  if (req.method === 'DELETE') {
    const { date } = req.body ?? {};
    if (typeof date !== 'string' || !isValidDate(date)) {
      return res.status(400).json({ message: 'A valid date is required.' });
    }

    try {
      const rows = await sql`DELETE FROM calendar_events WHERE date = ${date}::date RETURNING date`;
      if (rows.length) return res.status(200).json({ message: 'Event deleted successfully' });
      return res.status(404).json({ message: 'Event not found' });
    } catch (error) {
      console.error('Error deleting calendar event from database:', error);
      return res.status(500).json({ message: 'Failed to delete event' });
    }
  }

  res.setHeader('Allow', 'GET, POST, DELETE');
  return res.status(405).json({ message: 'Method not allowed' });
}
