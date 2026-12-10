<div align="center">
  <img src="./urologue-khayati/public/assets/Logo.svg" alt="Urologe Khayati logo" width="104" />
  <h1>Urologe Khayati</h1>
  <p>
    A multilingual website for the urology practice of Dr. Souhail Khayati in Hausmannstätten, Austria.
  </p>
  <p>
    <a href="https://urologe-khayati.at">Visit the website</a>
  </p>
</div>

---

## About

This project is the public website for Dr. Souhail Khayati’s medical practice. It helps visitors learn about the practice, browse its services, find contact information, and choose their preferred language.

## Highlights

- **Five languages:** German, English, French, Italian, and Arabic, including right-to-left layout for Arabic.
- **Practice information:** doctor profile, clinic information, services, contact details, and appointment enquiries.
- **Avicenna:** a tightly constrained medical-information assistant backed by a free OpenRouter instruct model when configured. It answers basic questions only, does not diagnose or prescribe, and directs patients to a qualified doctor.
- **Contact form:** server-side validation, Google reCAPTCHA, and email delivery through Resend.
- **Search foundations:** server-rendered pages, localized metadata, canonical and `hreflang` links, structured data, `robots.txt`, and an XML sitemap.
- **Responsive interface:** designed for desktop and mobile screens.

## Technology

| Area | Tools |
| --- | --- |
| Framework | Next.js 14, Pages Router |
| UI | React 18, TypeScript, Material UI |
| Forms and validation | React Hook Form, Zod |
| Data | Neon Postgres |
| Email | Resend |
| Hosting | Vercel |

## Project structure

```text
urologue-khayati/
├── components/     Reusable UI, page sections, and Avicenna FAQ assistant
├── database/       Database schema
├── i18n/           Translation files
├── lib/            Shared helpers and database utilities
├── pages/          Pages Router routes and API endpoints
├── public/         Static assets, robots.txt, and verification files
├── scripts/        Local setup utilities
└── styles/         Global and page styles
```

## Run locally

**Requirements:** Node.js 24 and npm.

```bash
cd urologue-khayati
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the site.

Useful commands:

```bash
npm run lint    # Check code style
npm run build   # Create a production build
npm run start   # Run the production build locally
```

## Environment configuration

Features that connect to external services need their own credentials configured in a local environment file or the deployment platform’s environment-variable settings. Never commit real secrets.

The contact form uses:

```text
RESEND_API_KEY=
RESEND_FROM_EMAIL=
CONTACT_TO_EMAIL=
RECAPTCHA_SECRET_KEY=
```

Database-backed functionality uses:

```text
DATABASE_URL=
```

Avicenna can use the free `meta-llama/llama-3.3-8b-instruct:free` model through OpenRouter. Add the server-only key below to enable model responses; without it, the assistant uses safe fallback responses:

```text
OPENROUTER_API_KEY=
OPENROUTER_MODEL=nvidia/nemotron-3.5-lightning:free
NEXT_PUBLIC_SITE_URL=https://urologe-khayati.at
```

Questions are truncated and are not stored as chat history by this application. They are transmitted to the configured external model provider for processing. The provider key is never exposed to the browser.

The Resend sender address must belong to a domain verified with Resend. For database initialization and deployment notes, see [`urologue-khayati/DATABASE_SETUP.md`](./urologue-khayati/DATABASE_SETUP.md).

## Privacy and medical information

Visitors should not enter personal or medical details into Avicenna. It is not a diagnostic tool, does not provide consultations, and does not replace advice from a qualified healthcare professional. In an emergency, contact local emergency services.

## License

This repository does not currently specify a license. Contact the repository owner before reusing its code or assets.
