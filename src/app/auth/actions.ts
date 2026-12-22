'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getCurrentUser, homeFor, safeNext } from '@/lib/auth';
import { getT } from '@/lib/i18n/server';

export type FormState = { error?: string; message?: string } | undefined;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

function text(formData: FormData, key: string, max = 200): string {
  return String(formData.get(key) ?? '').trim().slice(0, max);
}

async function siteOrigin(): Promise<string> {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '');
  const h = await headers();
  const origin = h.get('origin');
  if (origin) return origin;
  const host = h.get('x-forwarded-host') ?? h.get('host');
  const proto = h.get('x-forwarded-proto') ?? 'https';
  return `${proto}://${host}`;
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const { t } = await getT();
  const email = text(formData, 'email').toLowerCase();
  const password = String(formData.get('password') ?? '');
  const next = safeNext(formData.get('next'));

  if (!EMAIL_RE.test(email) || !password) {
    return { error: t('err.badInput') };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.code === 'email_not_confirmed') {
      return { error: t('err.notConfirmed') };
    }
    // Same message for wrong email or wrong password, so accounts can't be probed.
    return { error: t('err.wrongLogin') };
  }

  const user = await getCurrentUser();
  redirect(next ?? homeFor(user?.role ?? 'applicant'));
}

export async function signup(_prev: FormState, formData: FormData): Promise<FormState> {
  const { t } = await getT();
  const fullName = text(formData, 'full_name', 100);
  const email = text(formData, 'email').toLowerCase();
  const password = String(formData.get('password') ?? '');
  const confirm = String(formData.get('confirm_password') ?? '');

  if (fullName.length < 2) return { error: t('err.nameRequired') };
  if (!EMAIL_RE.test(email)) return { error: t('err.badEmail') };
  if (password.length < MIN_PASSWORD) {
    return { error: t('err.passwordShort', { n: MIN_PASSWORD }) };
  }
  if (password !== confirm) return { error: t('err.passwordMismatch') };
  if (formData.get('accept_terms') !== 'on') return { error: t('err.acceptTerms') };

  const supabase = await createClient();
  const origin = await siteOrigin();

  // Everyone who signs up here is an applicant (sql/002 trigger).
  // Companies get their account from the admins, with a code.
  const { data: signUpData, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/confirm`,
      data: { full_name: fullName },
    },
  });

  if (error) {
    if (error.code === 'weak_password') return { error: t('err.weakPassword') };
    if (error.code === 'over_email_send_rate_limit') {
      return { error: t('err.tooMany') };
    }
    return { error: t('err.signupFailed') };
  }

  // Email confirmation off → signed in already: go straight to the account.
  if (signUpData.session) redirect('/account');

  return {
    message:
      t('msg.signupCheckEmail'),
  };
}

export async function forgotPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const { t } = await getT();
  const email = text(formData, 'email').toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: t('err.badEmail') };

  const supabase = await createClient();
  const origin = await siteOrigin();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/confirm?next=/reset-password`,
  });

  // Same answer whether or not the account exists.
  return { message: t('msg.resetSent') };
}

export async function resetPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const { t } = await getT();
  const password = String(formData.get('password') ?? '');
  const confirm = String(formData.get('confirm_password') ?? '');

  if (password.length < MIN_PASSWORD) {
    return { error: t('err.passwordShort', { n: MIN_PASSWORD }) };
  }
  if (password !== confirm) return { error: t('err.passwordMismatch') };

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: t('err.linkExpired') };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === 'same_password') return { error: t('err.samePassword') };
    return { error: t('err.resetFailed') };
  }

  const user = await getCurrentUser();
  redirect(homeFor(user?.role ?? 'applicant'));
}

export async function logout(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
