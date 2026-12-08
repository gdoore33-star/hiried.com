import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { safeNext } from '@/lib/auth';

// Landing page for links in Supabase emails (sign-up confirmation and
// password reset). Supports both link styles Supabase can send.
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const next = safeNext(searchParams.get('next'));

  const supabase = await createClient();
  let ok = false;

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    ok = !error;
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
  }

  const target = request.nextUrl.clone();
  target.search = '';

  if (!ok) {
    target.pathname = '/login';
    target.searchParams.set('error', 'link');
    return NextResponse.redirect(target);
  }

  if (type === 'recovery') {
    target.pathname = '/reset-password';
  } else if (next) {
    target.pathname = next;
  } else {
    target.pathname = '/login';
    target.searchParams.set('confirmed', '1');
    // Signed in already; /login sends them on to their own home.
  }
  return NextResponse.redirect(target);
}
