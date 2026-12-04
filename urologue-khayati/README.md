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

Set `DATABASE_URL` in your local environment. Admin username, password hash, and session-signing secret are initialized and stored in the database by the setup command below.

Run `npm run db:setup` from the app directory to initialize the database and securely enter the initial admin credentials. The password is hashed before it is stored, and a random session-signing secret is generated automatically.

The admin page is protected with:

- HTTP-only, secure cookie session
- PBKDF2 password verification
- Server-side validation on every request
- No trusted auth state in browser JavaScript

Do not commit real credentials into version control. Use your deployment platform's secret environment variables instead.

## Contact email configuration

The contact form sends messages directly from the browser through EmailJS. Configure these public variables locally or in the deployment platform:

```text
NEXT_PUBLIC_EMAILJS_SERVICE_ID=service_qskou9m
NEXT_PUBLIC_EMAILJS_TEMPLATE_ID=template_zcmubp9
NEXT_PUBLIC_EMAILJS_PUBLIC_KEY=your_emailjs_public_key
EMAILJS_FROM_EMAIL=urologekhayati@gmail.com
CONTACT_TO_EMAIL=ordination@urologe-khayati.at
```

The public key is available in the EmailJS dashboard under Account > General. Configure template `template_zcmubp9` with `From Email` set to `urologekhayati@gmail.com`, `To Email` set to `ordination@urologe-khayati.at`, and `Reply-To` set to `{{email}}`. The template body can use `name`, `email`, `phone`, and `message`.

EmailJS reCAPTCHA V2 verification must remain disabled for this template because the website contact form does not use CAPTCHA.

Do not commit private credentials. The EmailJS public key is safe to expose in client-side code; keep database credentials and other secrets only in local `.env.local` or deployment-platform environment variables.
