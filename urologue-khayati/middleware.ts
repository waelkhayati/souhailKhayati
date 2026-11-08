import { NextRequest, NextResponse } from 'next/server';

export function middleware(request: NextRequest) {
  const segments = request.nextUrl.pathname.split('/').filter(Boolean);
  const firstSegment = segments[0];
  const hasLocalePrefix = Boolean(firstSegment?.match(/^[a-z]{2}(?:[-_][a-z0-9]+)*$/i));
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

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.).*)'],
};
