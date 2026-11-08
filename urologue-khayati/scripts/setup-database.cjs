require('dotenv').config();

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline/promises');
const { neon } = require('@neondatabase/serverless');

const HASH_ITERATIONS = 200000;

async function promptLine(question) {
  const terminal = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await terminal.question(question)).trim();
  } finally {
    terminal.close();
  }
}

function promptHidden(question) {
  const input = process.stdin;
  if (!input.isTTY || typeof input.setRawMode !== 'function') {
    throw new Error('Run this setup command in an interactive terminal to enter the admin password securely.');
  }

  return new Promise((resolve, reject) => {
    const wasRaw = input.isRaw;
    let password = '';
    process.stdout.write(question);
    input.setRawMode(true);
    input.resume();

    const restore = () => {
      input.removeListener('data', onData);
      input.setRawMode(wasRaw);
      input.pause();
      process.stdout.write('\n');
    };

    const onData = (keyBuffer) => {
      const key = keyBuffer.toString('utf8');
      if (key === '\u0003') {
        restore();
        reject(new Error('Admin credential setup cancelled.'));
      } else if (key === '\r' || key === '\n') {
        restore();
        resolve(password);
      } else if (key === '\u007f' || key === '\b') {
        password = Array.from(password).slice(0, -1).join('');
      } else if (!key.startsWith('\u001b') && key >= ' ') {
        password += key;
      }
    };

    input.on('data', onData);
  });
}

function createPasswordHash(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, HASH_ITERATIONS, 32, 'sha256').toString('hex');
  return `${salt}:${hash}`;
}

async function getAdminCredentials(sql) {
  const currentAdmin = await sql`SELECT username FROM admin_credentials WHERE id = 1 LIMIT 1`;
  if (currentAdmin.length) {
    const replace = await promptLine(`Admin "${currentAdmin[0].username}" exists. Replace its credentials? (y/N): `);
    if (replace.toLowerCase() !== 'y') {
      return null;
    }
  }

  const username = await promptLine('Admin username: ');
  if (!username) {
    throw new Error('Admin username cannot be empty.');
  }

  const password = await promptHidden('Admin password (input hidden): ');
  if (!password) {
    throw new Error('Admin password cannot be empty.');
  }
  const confirmation = await promptHidden('Confirm admin password: ');
  if (password !== confirmation) {
    throw new Error('Passwords do not match.');
  }

  return { username, passwordHash: createPasswordHash(password) };
}

async function main() {
  const { DATABASE_URL } = process.env;
  if (!DATABASE_URL) {
    throw new Error('Set DATABASE_URL in your local .env first.');
  }

  const sql = neon(DATABASE_URL);
  try {
    await sql`SELECT 1 FROM admin_credentials LIMIT 1`;
    await sql`SELECT 1 FROM admin_settings LIMIT 1`;
  } catch {
    throw new Error('Database tables are missing. Run database/schema.sql in the Neon SQL Editor first.');
  }

  const settings = await sql`SELECT id, session_secret FROM admin_settings WHERE id = 1 LIMIT 1`;
  if (!settings.length || !settings[0].session_secret) {
    await sql`
      INSERT INTO admin_settings (id, session_secret)
      VALUES (1, ${crypto.randomBytes(32).toString('hex')})
      ON CONFLICT (id) DO UPDATE
      SET session_secret = EXCLUDED.session_secret, updated_at = now()
    `;
  }

  const credentials = await getAdminCredentials(sql);
  if (credentials) {
    await sql`
      INSERT INTO admin_credentials (id, username, password_hash, updated_at)
      VALUES (1, ${credentials.username}, ${credentials.passwordHash}, now())
      ON CONFLICT (id) DO UPDATE
      SET username = EXCLUDED.username,
          password_hash = EXCLUDED.password_hash,
          updated_at = now()
    `;
  }

  const defaultSchedule = Array.from({ length: 7 }, (_, day) => ({
    isOpen: day === 3 || day === 5,
    intervals: day === 3 || day === 5 ? [{ opensAt: '16:00', closesAt: '20:00' }] : [],
  }));
  const savedScheduleRows = await sql`SELECT days FROM working_days WHERE id = 1 LIMIT 1`;
  const savedSchedule = savedScheduleRows[0]?.days;
  const hasHoursSchedule = Array.isArray(savedSchedule) && savedSchedule.length === 7 && savedSchedule.every((day) => day && typeof day === 'object' && typeof day.isOpen === 'boolean' && Array.isArray(day.intervals) && (!day.isOpen || day.intervals.length > 0));

  await sql`
    INSERT INTO working_days (id, days)
    VALUES (1, ${JSON.stringify(defaultSchedule)}::jsonb)
    ON CONFLICT (id) DO NOTHING
  `;

  const dataDirectory = path.join(process.cwd(), '.data');
  const workingDaysFile = path.join(dataDirectory, 'working-days.json');
  if (fs.existsSync(workingDaysFile) && !hasHoursSchedule) {
    const workingDays = JSON.parse(fs.readFileSync(workingDaysFile, 'utf8'));
    if (Array.isArray(workingDays) && workingDays.every((day) => Number.isInteger(day) && day >= 0 && day <= 6)) {
      const migratedSchedule = defaultSchedule.map((day, index) => ({ ...day, isOpen: workingDays.includes(index) }));
      await sql`
        INSERT INTO working_days (id, days)
        VALUES (1, ${JSON.stringify(migratedSchedule)}::jsonb)
        ON CONFLICT (id) DO UPDATE SET days = EXCLUDED.days
      `;
    }
  }

  const eventsFile = path.join(dataDirectory, 'calendar-events.json');
  if (fs.existsSync(eventsFile)) {
    const events = JSON.parse(fs.readFileSync(eventsFile, 'utf8'));
    for (const [date, event] of Object.entries(events)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !event || typeof event.message !== 'string' || !event.message.trim()) {
        continue;
      }
      const createdAt = Number(event.createdAt) || Date.now();
      await sql`
        INSERT INTO calendar_events (date, message, created_at)
        VALUES (${date}::date, ${event.message.trim()}, ${createdAt})
        ON CONFLICT (date) DO UPDATE
        SET message = EXCLUDED.message, created_at = EXCLUDED.created_at
      `;
    }
  }

  console.log(credentials ? 'Database initialized, admin credentials saved, and existing data imported.' : 'Database initialized and existing data imported; existing admin credentials were kept.');
}

main().catch((error) => {
  console.error('Database setup failed:', error.message);
  process.exitCode = 1;
});