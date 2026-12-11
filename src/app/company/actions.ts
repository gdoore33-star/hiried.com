'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getMyCompany } from '@/lib/company';
import { EDUCATION_LEVELS } from '@/lib/jobs';
import { isOwnStorageUrl } from '@/lib/storage-url';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasAdminKey } from '@/lib/supabase/admin';
import { hashCode, normalizeCode } from '@/lib/codes';
import { emailAdminNewRequest, emailContractRequestReceived } from '@/lib/emails';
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

  await Promise.all([emailContractRequestReceived(email, companyName), emailAdminNewRequest(companyName, email)]);

  return {
    message: 'وصلنا طلبكم! بيتم الرد عليكم خلال ١٠ دقائق على إيميل الشركة، ومعه كود الدخول بعد الموافقة.',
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

  // Accounts made before this fix may have been given the applicant role.
  // The valid code proves this is the company's own account, so correct it
  // (never touches an admin).
  await admin.from('profiles').update({ role: 'company' }).eq('id', company.owner_id).eq('role', 'applicant');

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password: code });
  if (error) return fail();

  redirect('/company');
}

// ---------------------------------------------------------------------------
// Company dashboard (signed-in company with an active contract)
// ---------------------------------------------------------------------------

export type JobState = { error?: string; message?: string } | undefined;

function jobFields(formData: FormData) {
  return {
    title: text(formData, 'title', 120),
    description: text(formData, 'description', 4000),
    city: text(formData, 'city', 60) || null,
    job_type: text(formData, 'job_type', 40) || null,
    education: EDUCATION_LEVELS.includes(text(formData, 'education', 40)) ? text(formData, 'education', 40) : null,
  };
}

export async function createJob(_prev: JobState, formData: FormData): Promise<JobState> {
  const { supabase, company, active } = await getMyCompany();
  if (!company || !active) return { error: 'عقد الشركة غير فعّال.' };
  const f = jobFields(formData);
  if (f.title.length < 3) return { error: 'اكتبوا المسمى الوظيفي.' };
  if (f.description.length < 20) return { error: 'اكتبوا وصف للوظيفة (٢٠ حرف على الأقل).' };

  const { error } = await supabase.from('jobs').insert({ ...f, company_id: company.id, is_open: true });
  if (error) return { error: 'تعذر نشر الوظيفة. حاولوا مرة أخرى.' };
  revalidatePath('/company');
  return { message: 'تم نشر الوظيفة، وصارت تطلع في الموقع.' };
}

export async function updateJob(_prev: JobState, formData: FormData): Promise<JobState> {
  const { supabase, company, active } = await getMyCompany();
  if (!company || !active) return { error: 'عقد الشركة غير فعّال.' };
  const id = text(formData, 'job_id', 64);
  const f = jobFields(formData);
  if (f.title.length < 3) return { error: 'اكتبوا المسمى الوظيفي.' };
  const { error } = await supabase.from('jobs').update(f).eq('id', id).eq('company_id', company.id);
  if (error) return { error: 'تعذر الحفظ.' };
  revalidatePath(`/company/jobs/${id}`);
  return { message: 'تم الحفظ.' };
}

export async function toggleJob(formData: FormData): Promise<void> {
  const { supabase, company, active } = await getMyCompany();
  if (!company || !active) return;
  const id = text(formData, 'job_id', 64);
  const open = formData.get('open') === '1';
  await supabase.from('jobs').update({ is_open: open }).eq('id', id).eq('company_id', company.id);
  revalidatePath('/company');
  revalidatePath(`/company/jobs/${id}`);
}

export async function setApplicationStatus(formData: FormData): Promise<void> {
  const { supabase, company, active } = await getMyCompany();
  if (!company || !active) return;
  const appId = text(formData, 'application_id', 64);
  const status = text(formData, 'status', 40);
  const { data: allowed } = await supabase.rpc('application_statuses');
  if (!Array.isArray(allowed) || !allowed.includes(status)) return;
  await supabase.from('applications').update({ status }).eq('id', appId); // RLS: only this company's jobs
  revalidatePath('/company', 'layout');
}

export async function saveLogo(url: string): Promise<{ error?: string }> {
  const { user, supabase, company } = await getMyCompany();
  if (!company) return { error: 'الشركة غير موجودة.' };
  if (!isOwnStorageUrl(url, 'logos', user.id)) return { error: 'رابط الشعار غير صالح.' };
  const { error } = await supabase.from('companies').update({ logo_url: url }).eq('id', company.id);
  return error ? { error: 'تعذر حفظ الشعار.' } : {};
}
