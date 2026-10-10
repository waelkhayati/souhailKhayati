# Neon database setup

The admin APIs use Neon Postgres through `DATABASE_URL`. Run these steps once for the production database, and repeat the schema and seed steps if you create a separate development database.

## 1. Create the database

From the Vercel project dashboard, create a Neon Postgres database through the Marketplace/Storage integration. Choose the free plan if available. Copy the pooled connection string and use it as `DATABASE_URL`.

## 2. Create the tables

Open the Neon SQL Editor, paste the contents of [`database/schema.sql`](database/schema.sql), and run it. If the database is already set up, run the updated schema again; it safely creates the contact table and adds the optional additional phone column without overwriting saved details.

## 3. Set local environment variables

In the app's local `.env` file, set `DATABASE_URL` to the Neon connection string. Admin usernames, password hashes, and the session-signing secret are stored in the database; none of these belong in environment variables.

## 4. Seed credentials and migrate existing data

From the `urologue-khayati` app directory, run:

```text
npm run db:setup
```

The command creates a random session-signing secret in the database if one does not exist, then prompts for an admin username and password (the password is not shown while typing), hashes the password, and stores the credentials. It also imports `.data/working-days.json` and `.data/calendar-events.json` if present. If an admin already exists, the command asks before replacing the credentials. Re-running it imports local data again, so run it only when you intend local values to overwrite database values.

## 5. Configure Vercel

In Vercel Project Settings → Environment Variables, set `DATABASE_URL` to the pooled Neon connection string. Do not add admin username, password, or session-secret variables. Redeploy after changing environment variables.

The login password itself is never stored—only its PBKDF2 hash. The signed session secret is stored in the database.

The admin Google Business Profile card lets you edit the practice address and phone number. Saving writes these details to Neon, and the public Contact section and its map use the saved address and phone.

