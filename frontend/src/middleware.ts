import { NextRequest, NextResponse } from 'next/server';

/**
 * Route protection middleware.
 *
 * Protected routes → redirect to /login when atlas_auth cookie is absent.
 * Auth routes      → redirect to /dashboard when already authenticated.
 *
 * The cookie (`atlas_auth=1`) is set by webTokenStorage.setTokens() on login
 * and cleared by clearTokens() on logout.
 */

const PROTECTED_PREFIXES = [
  '/dashboard',
  '/members',
  '/subscriptions',
  '/attendance',
  '/billing',
  '/reports',
  '/settings',
  '/team',
  '/sessions',
  '/announcements',
  '/platform',
  '/staff',
  '/portal',
];

const AUTH_ROUTES = ['/login', '/register'];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isAuthed = req.cookies.has('atlas_auth');

  const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));
  const isAuthRoute = AUTH_ROUTES.some((p) => pathname === p || pathname.startsWith(p + '/'));

  // Not authenticated → redirect to /login
  if (isProtected && !isAuthed) {
    const dest = new URL('/login', req.url);
    dest.searchParams.set('next', pathname);
    return NextResponse.redirect(dest);
  }

  // Already authenticated → skip auth pages
  if (isAuthRoute && isAuthed) {
    return NextResponse.redirect(new URL('/dashboard', req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/members/:path*',
    '/subscriptions/:path*',
    '/attendance/:path*',
    '/billing/:path*',
    '/reports/:path*',
    '/settings/:path*',
    '/team/:path*',
    '/sessions/:path*',
    '/announcements/:path*',
    '/platform/:path*',
    '/staff/:path*',
    '/portal/:path*',
    '/login',
    '/register',
  ],
};
