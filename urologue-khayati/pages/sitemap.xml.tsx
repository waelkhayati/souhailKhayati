import type { GetServerSideProps } from 'next';

const SITE_URL = 'https://urologe-khayati.at';
const CONTENT_LAST_MODIFIED = '2026-11-08';

const locales = [
  { prefix: '', hreflang: 'de-AT' },
  { prefix: '/en-US', hreflang: 'en-US' },
  { prefix: '/fr-FR', hreflang: 'fr-FR' },
  { prefix: '/it-IT', hreflang: 'it-IT' },
  { prefix: '/ar_001', hreflang: 'ar-001' },
];

const publicPaths = [
  '/',
  '/leistungen',
  '/leistungen?tab=1',
  '/leistungen?tab=2',
  '/leistungen?tab=3',
  '/wahlarzt',
  '/arzt',
  '/kontakt',
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const urls = publicPaths
    .flatMap((path) =>
      locales.map(({ prefix }) => {
        const localizedPath = path === '/' && prefix ? prefix : `${prefix}${path}`;
        const currentUrl = `${SITE_URL}${localizedPath}`;
        const alternates = locales
          .map(
            (locale) =>
              `<xhtml:link rel="alternate" hreflang="${locale.hreflang}" href="${escapeXml(
                `${SITE_URL}${
                  path === '/' && locale.prefix ? locale.prefix : `${locale.prefix}${path}`
                }`
              )}"/>`
          )
          .join('');
        const defaultAlternate = `<xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(
          `${SITE_URL}${path}`
        )}"/>`;
        return `<url><loc>${escapeXml(currentUrl)}</loc><lastmod>${CONTENT_LAST_MODIFIED}</lastmod>${alternates}${defaultAlternate}</url>`;
      })
    )
    .join('');
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls}</urlset>`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.write(sitemap);
  res.end();

  return { props: {} };
};

export default function Sitemap() {
  return null;
}
