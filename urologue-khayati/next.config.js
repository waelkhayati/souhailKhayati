/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_GIT_BRANCH:
      process.env.VERCEL_GIT_COMMIT_REF ||
      process.env.GITHUB_HEAD_REF ||
      process.env.GITHUB_REF_NAME ||
      process.env.BRANCH_NAME ||
      '',
  },
  i18n: {
    locales: ["de-AT", "en-US", "fr-FR", "ar_001", "it-IT"],
    defaultLocale: "de-AT",
    localeDetection: false,
  },
  async rewrites() {
    return [
      { source: '/leistungen', destination: '/?page=leistungen' },
      { source: '/wahlarzt', destination: '/?page=wahlarzt' },
      { source: '/arzt', destination: '/?page=arzt' },
      { source: '/kontakt', destination: '/?page=kontakt' },
    ];
  },
};

module.exports = nextConfig;
