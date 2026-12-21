import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

// Pages that need a signed-in user. The role check itself happens on the
// server next to the data (src/lib/auth.ts) and in RLS; this is only the
// first, optimistic gate.
const PROTECTED_PREFIXES = ['/admin', '/company', '/account', '/reset-password', '/interview', '/session'];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    }
  );

  // Refreshes the session cookie if needed. getClaims() verifies the JWT.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);

  const path = request.nextUrl.pathname;
  const isPublic = ['/company/login', '/company/request', '/admin/login'].includes(path);
  const isProtected = !isPublic && PROTECTED_PREFIXES.some((p) => path === p || path.startsWith(p + '/'));

  if (!signedIn && isProtected) {
    const url = request.nextUrl.clone();
    const isAdmin = path === '/admin' || path.startsWith('/admin/');
    const isCompany = path === '/company' || path.startsWith('/company/');
    url.pathname = isAdmin ? '/admin/login' : isCompany ? '/company/login' : '/login';
    url.search = '';
    if (!isAdmin && !isCompany) url.searchParams.set('next', path);
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
};
