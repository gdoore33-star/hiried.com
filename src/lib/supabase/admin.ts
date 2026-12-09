import 'server-only';
import { createClient } from '@supabase/supabase-js';

// Server-only client with the project's SECRET key. It bypasses RLS, so it
// is used only after the caller has been checked (requireRole) or for the
// company code login. The key lives in Vercel env vars, never in the code.
export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) {
    throw new Error('SUPABASE_SECRET_KEY is not set (Vercel → Settings → Environment Variables).');
  }
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function hasAdminKey(): boolean {
  return Boolean(process.env.SUPABASE_SECRET_KEY);
}
