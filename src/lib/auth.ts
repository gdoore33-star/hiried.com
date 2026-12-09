import 'server-only';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export type Role = 'applicant' | 'company' | 'admin';

export type CurrentUser = {
  id: string;
  email: string;
  role: Role;
};

// Data Access Layer: the one place that reads the session and the role.
// Returns null when nobody is signed in.
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData?.user;
  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  const role = (profile?.role ?? 'applicant') as Role;
  return { id: user.id, email: user.email ?? '', role };
}

// Use at the top of any protected page or Server Action.
export async function requireRole(...allowed: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(allowed.includes('admin') ? '/admin/login' : allowed.includes('company') ? '/company/login' : '/login');
  }
  if (!allowed.includes(user.role)) redirect(homeFor(user.role));
  return user;
}

export function homeFor(role: Role): string {
  switch (role) {
    case 'admin':
      return '/admin';
    case 'company':
      return '/company';
    default:
      return '/account';
  }
}

// Only allow redirects to paths inside this site.
export function safeNext(next: unknown): string | null {
  if (typeof next !== 'string') return null;
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return null;
  return next;
}
