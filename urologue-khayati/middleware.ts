import { NextRequest, NextResponse } from 'next/server';

const LOCALE_BY_LANGUAGE: Record<string, string> = {
  ar: 'ar_001',
  de: 'de-AT',
  en: 'en-US',
  fr: 'fr-FR',
  it: 'it-IT',
};

const NEXT_LOCALES = new Set(['de-AT', 'en-US', 'fr-FR', 'ar_001', 'it-IT']);

export function middleware(request: NextRequest) {
  const segments = request.nextUrl.pathname.split('/').filter(Boolean);
  const firstSegment = segments[0];
  const localeMatch = firstSegment?.match(/^([a-z]{2})(?:[-_][a-z0-9]+)*$/i);
  const locale = localeMatch
    ? LOCALE_BY_LANGUAGE[localeMatch[1].toLowerCase()]
    : undefined;
  const hasLocalePrefix = Boolean(locale);
  const routeSegments = hasLocalePrefix ? segments.slice(1) : segments;

  const isAdminPage = routeSegments[0]?.toLowerCase() === 'admin';
  const isAdminApi =
    routeSegments[0]?.toLowerCase() === 'api' &&
    routeSegments[1]?.toLowerCase() === 'admin';

  if (isAdminPage || isAdminApi) {
    return new NextResponse(null, {
      status: 404,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  if (locale && firstSegment && !NEXT_LOCALES.has(firstSegment)) {
    const url = request.nextUrl.clone();
    const remainingPath = routeSegments.join('/');
    url.pathname = `/${locale}${remainingPath ? `/${remainingPath}` : ''}`;
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.).*)'],
};
