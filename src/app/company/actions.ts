'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasAdminKey } from '@/lib/supabase/admin';
import { hashCode, normalizeCode } from '@/lib/codes';
import type { FormState } from '@/app/auth/actions';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function text(formData: FormData, key: string, max = 200): string {
  return String(formData.get(key) ?? '').trim().slice(0, max);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// "Request a contract": company name + company email, nothing else.
export async function requestContract(_prev: FormState, formData: FormData): Promise<FormState> {
  const companyName = text(formData, 'company_name', 150);
  const email = text(formData, 'email', 254).toLowerCase();

  if (companyName.length < 2) return { error: 'أدخل اسم الشركة.' };
  if (!EMAIL_RE.test(email)) return { error: 'إيميل الشركة غير صحيح.' };

  const supabase = await createClient();
  const { error } = await supabase.from('company_requests').insert({ company_name: companyName, email });
  if (error) return { error: 'تعذر إرسال الطلب. حاول مرة أخرى.' };

  return {
    message: 'وصلنا طلبكم! بنراجعه ونرسل لكم كود الدخول على إيميل الشركة بعد الموافقة.',
  };
}

// Company login with the code the admins issued. The code is also the
// company account's password, so a normal Supabase session is created.
export async function loginWithCode(_prev: FormState, formData: FormData): Promise<FormState> {
  const code = normalizeCode(String(formData.get('code') ?? ''));
  const fail = async (msg = 'الكود غير صحيح.') => {
    await sleep(700); // slows down guessing
    return { error: msg };
  };
  if (!code) return fail();
  if (!hasAdminKey()) return { error: 'الدخول بالكود لسه ما تفعّل. تواصلوا مع إدارة Hiried.' };

  const admin = createAdminClient();
  const { data: company } = await admin
    .from('companies')
    .select('owner_id, status, access_expires_at')
    .eq('access_code_hash', hashCode(code))
    .maybeSingle();

  if (!company) return fail();
  if (company.status === 'suspended') return fail('تم إيقاف هذا الكود. تواصلوا مع إدارة Hiried.');
  if (company.status !== 'approved') return fail();
  if (!company.access_expires_at || new Date(company.access_expires_at) <= new Date()) {
    return fail('انتهت مدة العقد لهذا الكود. تواصلوا مع إدارة Hiried للتجديد.');
  }

  const { data: owner } = await admin.auth.admin.getUserById(company.owner_id);
  const email = owner?.user?.email;
  if (!email) return fail();

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password: code });
  if (error) return fail();

  redirect('/company');
}
