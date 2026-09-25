import type { NextApiRequest, NextApiResponse } from 'next';
import fs from 'fs';
import path from 'path';
import { isAdminAuthenticated, getSecurityHeaders } from '../../../lib/admin-auth';

const DATA_DIR = path.join(process.cwd(), '.data');
const CALENDAR_EVENTS_FILE = path.join(DATA_DIR, 'calendar-events.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export interface CalendarEvent {
  date: string; // YYYY-MM-DD format
  message: string;
  createdAt: number;
}

type CalendarEventsMap = Record<string, CalendarEvent>;

function getCalendarEvents(): CalendarEventsMap {
  try {
    if (fs.existsSync(CALENDAR_EVENTS_FILE)) {
      const data = fs.readFileSync(CALENDAR_EVENTS_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error reading calendar events:', error);
  }
  return {};
}

function saveCalendarEvents(events: CalendarEventsMap): boolean {
  try {
    fs.writeFileSync(CALENDAR_EVENTS_FILE, JSON.stringify(events, null, 2));
    return true;
  } catch (error) {
    console.error('Error saving calendar events:', error);
    return false;
  }
}

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  // Set security headers
  Object.entries(getSecurityHeaders()).forEach(([key, value]) => {
    res.setHeader(key, value);
  });

  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    // Public endpoint to retrieve calendar events (no auth required)
    const events = getCalendarEvents();
    return res.status(200).json({ events });
  }

  // Admin-only methods below
  if (!isAdminAuthenticated(req)) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  if (req.method === 'POST') {
    // Add or update event
    const { date, message } = req.body;

    if (!date || typeof date !== 'string' || !message || typeof message !== 'string') {
      return res.status(400).json({ message: 'Date and message are required' });
    }

    // Validate date format (YYYY-MM-DD)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: 'Invalid date format. Use YYYY-MM-DD' });
    }

    const events = getCalendarEvents();
    events[date] = {
      date,
      message: message.trim(),
      createdAt: Date.now(),
    };

    const success = saveCalendarEvents(events);
    if (success) {
      return res.status(200).json({ message: 'Event saved successfully', event: events[date] });
    } else {
      return res.status(500).json({ message: 'Failed to save event' });
    }
  }

  if (req.method === 'DELETE') {
    // Delete event
    const { date } = req.body;

    if (!date || typeof date !== 'string') {
      return res.status(400).json({ message: 'Date is required' });
    }

    const events = getCalendarEvents();
    if (events[date]) {
      delete events[date];
      const success = saveCalendarEvents(events);
      if (success) {
        return res.status(200).json({ message: 'Event deleted successfully' });
      }
    }

    return res.status(404).json({ message: 'Event not found' });
  }

  res.setHeader('Allow', 'GET, POST, DELETE');
  return res.status(405).json({ message: 'Method not allowed' });
}
