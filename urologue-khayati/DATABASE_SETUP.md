# Neon database setup

The admin APIs use Neon Postgres through `DATABASE_URL`. Run these steps once for the production database, and repeat the schema and seed steps if you create a separate development database.

## 1. Create the database

From the Vercel project dashboard, create a Neon Postgres database through the Marketplace/Storage integration. Choose the free plan if available. Copy the pooled connection string and use it as `DATABASE_URL`.

## 2. Create the tables

Open the Neon SQL Editor, paste the contents of [`database/schema.sql`](database/schema.sql), and run it. If the database is already set up, run the updated schema again; it safely creates missing tables and indexes without overwriting saved details.

## 3. Set local environment variables

In the app's local `.env` file, set `DATABASE_URL` to the Neon connection string. Admin usernames, password hashes, and the session-signing secret are stored in the database; none of these belong in environment variables.

## 4. Seed credentials and migrate existing data

From the `urologue-khayati` app directory, run:

```text
npm run db:setup
```

The command creates a random session-signing secret in the database if one does not exist, then prompts for an admin username and password (the password is not shown while typing), hashes the password, and stores the credentials. It also imports `.data/working-days.json` and `.data/calendar-events.json` if present. If an admin already exists, the command asks before replacing the credentials. Re-running it imports local data again, so run it only when you intend local values to overwrite database values.

## 5. Configure Vercel

In Vercel Project Settings → Environment Variables, set `DATABASE_URL` to the pooled Neon connection string. Do not add admin username, password, or session-secret variables. For live-chat email alerts, ensure `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, and `CONTACT_TO_EMAIL` are configured. Add `CRON_SECRET` as a long random secret for the scheduled chat-retention job. Keep `NEXT_PUBLIC_LIVE_CHAT_ENABLED` unset or `false` until the database schema is applied, all provider settings are verified, and the legal review approves the feature; then set it to `true` and redeploy.

The login password itself is never stored—only its PBKDF2 hash. The signed session secret is stored in the database.

The admin Google Business Profile card lets you edit the practice address and phone number. Saving writes these details to Neon, and the public Contact section and its map use the saved address and phone.

## Live chat

The Avicenna live-chat handoff is a separate, human-only channel for appointment and practice-administration questions. It stores messages in Neon for up to 30 days; patients can end a chat to delete its messages immediately. It never sends chat contents to Avicenna or by email. A content-free Resend notification tells the practice to check the protected, mobile-friendly `/team-chat` inbox. The inbox uses the existing admin credentials; the admin dashboard and admin APIs remain blocked.

Before enabling it, run the current `database/schema.sql` in the Neon SQL Editor. Configure `CRON_SECRET` and deploy the daily `/api/cron/purge-chat` job from `vercel.json`. The API also removes expired conversations when used, as a backup to the scheduled job.

The chat is not end-to-end encrypted and must not be used for symptoms, diagnoses, medical records, treatment advice, or emergencies. Confirm the Neon data region, Resend/Neon processing terms, retention, and Austrian medical confidentiality requirements with the practice's privacy adviser before inviting patients. Free service tiers have usage limits and no production SLA; monitor usage and upgrade before exceeding provider limits.
