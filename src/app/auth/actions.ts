'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getCurrentUser, homeFor, safeNext } from '@/lib/auth';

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
  const email = text(formData, 'email').toLowerCase();
  const password = String(formData.get('password') ?? '');
  const next = safeNext(formData.get('next'));

  if (!EMAIL_RE.test(email) || !password) {
    return { error: 'أدخل البريد الإلكتروني وكلمة المرور بشكل صحيح.' };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.code === 'email_not_confirmed') {
      return { error: 'لم يتم تأكيد بريدك الإلكتروني بعد. افتح رسالة التأكيد في بريدك.' };
    }
    // Same message for wrong email or wrong password, so accounts can't be probed.
    return { error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' };
  }

  const user = await getCurrentUser();
  redirect(next ?? homeFor(user?.role ?? 'applicant'));
}

export async function signup(_prev: FormState, formData: FormData): Promise<FormState> {
  const accountType = text(formData, 'account_type') === 'company' ? 'company' : 'applicant';
  const fullName = text(formData, 'full_name', 100);
  const companyName = text(formData, 'company_name', 150);
  const email = text(formData, 'email').toLowerCase();
  const password = String(formData.get('password') ?? '');
  const confirm = String(formData.get('confirm_password') ?? '');

  if (fullName.length < 2) return { error: 'أدخل الاسم الكامل.' };
  if (accountType === 'company' && companyName.length < 2) return { error: 'أدخل اسم الشركة.' };
  if (!EMAIL_RE.test(email)) return { error: 'البريد الإلكتروني غير صحيح.' };
  if (password.length < MIN_PASSWORD) {
    return { error: `كلمة المرور يجب أن تكون ${MIN_PASSWORD} أحرف على الأقل.` };
  }
  if (password !== confirm) return { error: 'كلمتا المرور غير متطابقتين.' };

  const supabase = await createClient();
  const origin = await siteOrigin();

  // The role is NOT taken from here as-is: the database trigger
  // (sql/001_auth_signup.sql) only accepts 'applicant' or 'company',
  // and creates the company as 'pending'. Admin is never set from the site.
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/confirm`,
      data: {
        account_type: accountType,
        full_name: fullName,
        company_name: accountType === 'company' ? companyName : null,
      },
    },
  });

  if (error) {
    if (error.code === 'weak_password') return { error: 'كلمة المرور ضعيفة، اختر كلمة أقوى.' };
    if (error.code === 'over_email_send_rate_limit') {
      return { error: 'محاولات كثيرة، حاول مرة أخرى بعد قليل.' };
    }
    return { error: 'تعذر إنشاء الحساب. حاول مرة أخرى.' };
  }

  return {
    message:
      'تم إنشاء الحساب. أرسلنا رسالة تأكيد إلى بريدك الإلكتروني، افتحها لتفعيل الحساب ثم سجّل الدخول.',
  };
}

export async function forgotPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = text(formData, 'email').toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: 'البريد الإلكتروني غير صحيح.' };

  const supabase = await createClient();
  const origin = await siteOrigin();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/confirm?next=/reset-password`,
  });

  // Same answer whether or not the account exists.
  return { message: 'إذا كان البريد مسجلاً لدينا، ستصلك رسالة فيها رابط لتعيين كلمة مرور جديدة.' };
}

export async function resetPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const password = String(formData.get('password') ?? '');
  const confirm = String(formData.get('confirm_password') ?? '');

  if (password.length < MIN_PASSWORD) {
    return { error: `كلمة المرور يجب أن تكون ${MIN_PASSWORD} أحرف على الأقل.` };
  }
  if (password !== confirm) return { error: 'كلمتا المرور غير متطابقتين.' };

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: 'انتهت صلاحية الرابط. اطلب رابطاً جديداً.' };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === 'same_password') return { error: 'اختر كلمة مرور مختلفة عن السابقة.' };
    return { error: 'تعذر تحديث كلمة المرور. حاول مرة أخرى.' };
  }

  const user = await getCurrentUser();
  redirect(homeFor(user?.role ?? 'applicant'));
}

export async function logout(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
