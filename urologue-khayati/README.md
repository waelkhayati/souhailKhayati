This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/basic-features/font-optimization) to automatically optimize and load Inter, a custom Google Font.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js/) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/deployment) for more details.

## Admin access

This project includes a protected admin area at `/admin` and a login page at `/admin/login`.

Before running the app, set the following values in your environment:

```bash
ADMIN_USERNAME=your_admin_username
ADMIN_PASSWORD_HASH=<pbkdf2_hash>
ADMIN_SESSION_SECRET=<random_32_byte_secret>
```

Generate a password hash with:

```bash
node -e "const crypto=require('crypto'); const salt=crypto.randomBytes(16).toString('hex'); const hash=crypto.pbkdf2Sync('your_password_here', salt, 200000, 32, 'sha256').toString('hex'); console.log(`${salt}:${hash}`);"
```

Generate a strong session key with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

The admin page is protected with:

- HTTP-only, secure cookie session
- PBKDF2 password verification
- Server-side validation on every request
- No trusted auth state in browser JavaScript

Do not commit real credentials into version control. Use your deployment platform's secret environment variables instead.
