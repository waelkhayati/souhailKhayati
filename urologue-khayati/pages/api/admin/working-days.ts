import type { NextApiRequest, NextApiResponse } from 'next';
import fs from 'fs';
import path from 'path';
import { isAdminAuthenticated, getSecurityHeaders } from '../../../lib/admin-auth';

const DATA_DIR = path.join(process.cwd(), '.data');
const WORKING_DAYS_FILE = path.join(DATA_DIR, 'working-days.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DEFAULT_WORKING_DAYS = [3, 5]; // Wednesday (3) and Friday (5), 0-6 (Sun-Sat)

function getWorkingDays(): number[] {
  try {
    if (fs.existsSync(WORKING_DAYS_FILE)) {
      const data = fs.readFileSync(WORKING_DAYS_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error reading working days:', error);
  }
  return DEFAULT_WORKING_DAYS;
}

function saveWorkingDays(days: number[]): boolean {
  try {
    fs.writeFileSync(WORKING_DAYS_FILE, JSON.stringify(days, null, 2));
    return true;
  } catch (error) {
    console.error('Error saving working days:', error);
    return false;
  }
}

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  // Set security headers
  Object.entries(getSecurityHeaders()).forEach(([key, value]) => {
    res.setHeader(key, value);
  });

  if (!isAdminAuthenticated(req)) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    // Retrieve working days
    const workingDays = getWorkingDays();
    return res.status(200).json({ workingDays });
  }

  if (req.method === 'POST') {
    // Update working days
    const { workingDays } = req.body;

    if (!Array.isArray(workingDays) || !workingDays.every((d) => typeof d === 'number' && d >= 0 && d <= 6)) {
      return res.status(400).json({ message: 'Invalid working days format. Must be array of numbers 0-6.' });
    }

    const success = saveWorkingDays(workingDays);
    if (success) {
      return res.status(200).json({ message: 'Working days updated successfully', workingDays });
    } else {
      return res.status(500).json({ message: 'Failed to save working days' });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ message: 'Method not allowed' });
}
