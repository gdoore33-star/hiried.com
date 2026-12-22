'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getMyCompany } from '@/lib/company';
import { EDUCATION_LEVELS, JOB_TYPE_OPTIONS, splitList } from '@/lib/jobs';
import { getT } from '@/lib/i18n/server';
import { STAGE_VALUES, stageInfo } from '@/lib/track';
import { isOwnStorageUrl } from '@/lib/storage-url';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasAdminKey } from '@/lib/supabase/admin';
import { hashCode, normalizeCode } from '@/lib/codes';
import { emailAdminNewRequest, emailContractRequestReceived, emailStageUpdate } from '@/lib/emails';
import type { FormState } from '@/app/auth/actions';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function text(formData: FormData, key: string, max = 200): string {
  return String(formData.get(key) ?? '').trim().slice(0, max);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// "Request a contract": company name + company email, nothing else.
export async function requestContract(_prev: FormState, formData: FormData): Promise<FormState> {
  const { t } = await getT();
  const companyName = text(formData, 'company_name', 150);
  const email = text(formData, 'email', 254).toLowerCase();

  if (companyName.length < 2) return { error: t('err.companyName') };
  if (!EMAIL_RE.test(email)) return { error: t('err.companyEmail') };

  const supabase = await createClient();
  const { error } = await supabase.from('company_requests').insert({ company_name: companyName, email });
  if (error) return { error: t('err.requestFailed') };

  await Promise.all([emailContractRequestReceived(email, companyName), emailAdminNewRequest(companyName, email)]);

  return {
    message: t('msg.requestReceived'),
  };
}

// Company login with the code the admins issued. The code is also the
// company account's password, so a normal Supabase session is created.
export async function loginWithCode(_prev: FormState, formData: FormData): Promise<FormState> {
  const { t } = await getT();
  const code = normalizeCode(String(formData.get('code') ?? ''));
  const fail = async (msg = t('err.badCode')) => {
    await sleep(700); // slows down guessing
    return { error: msg };
  };
  if (!code) return fail();
  if (!hasAdminKey()) return { error: t('err.codeDisabled') };

  const admin = createAdminClient();
  const { data: company } = await admin
    .from('companies')
    .select('owner_id, status, access_expires_at')
    .eq('access_code_hash', hashCode(code))
    .maybeSingle();

  if (!company) return fail();
  if (company.status === 'suspended') return fail(t('err.codeExpired'));
  if (company.status !== 'approved') return fail();
  if (!company.access_expires_at || new Date(company.access_expires_at) <= new Date()) {
    return fail(t('err.codeExpired'));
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

function int(formData: FormData, key: string, max: number): number | null {
  const n = Number(String(formData.get(key) ?? '').replace(/[^\d]/g, ''));
  return Number.isFinite(n) && n > 0 ? Math.min(Math.round(n), max) : null;
}

function jobFields(formData: FormData) {
  const education = text(formData, 'education', 40);
  const jobType = text(formData, 'job_type', 40);
  let salaryMin = int(formData, 'salary_min', 1000000);
  let salaryMax = int(formData, 'salary_max', 1000000);
  if (salaryMin && salaryMax && salaryMin > salaryMax) [salaryMin, salaryMax] = [salaryMax, salaryMin];
  return {
    title: text(formData, 'title', 120),
    title_en: text(formData, 'title_en', 120) || null,
    description: text(formData, 'description', 4000),
    city: text(formData, 'city', 60) || null,
    job_type: JOB_TYPE_OPTIONS.includes(jobType) ? jobType : null,
    education: EDUCATION_LEVELS.includes(education) ? education : null,
    salary_min: salaryMin,
    salary_max: salaryMax,
    benefits: text(formData, 'benefits', 1500) || null,
    skills: splitList(text(formData, 'skills', 1500), 20),
    experience_years: int(formData, 'experience_years', 40),
    interview_questions: splitList(String(formData.get('interview_questions') ?? '').replace(/[,،]/g, ' '), 15, 300),
    challenge: text(formData, 'challenge', 2000) || null,
  };
}

export async function createJob(_prev: JobState, formData: FormData): Promise<JobState> {
  const { supabase, company, active } = await getMyCompany();
  if (!company || !active) return { error: 'عقد الشركة غير فعّال.' };
  const f = jobFields(formData);
  if (f.title.length < 3) return { error: 'اكتبوا المسمى الوظيفي.' };
  if (!f.title_en || f.title_en.length < 2) return { error: 'اكتبوا المسمى الوظيفي بالإنجليزي.' };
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
  if (!f.title_en || f.title_en.length < 2) return { error: 'اكتبوا المسمى الوظيفي بالإنجليزي.' };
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

// Hiried Track: the company moves an application to a stage, with an optional
// message (ready-made or its own). The applicant gets an email.
export type StageState = { error?: string; message?: string } | undefined;

export async function setStage(_prev: StageState, formData: FormData): Promise<StageState> {
  const { supabase, company, active } = await getMyCompany();
  if (!company || !active) return { error: 'عقد الشركة غير فعّال.' };
  const appId = text(formData, 'application_id', 64);
  const stage = text(formData, 'stage', 40);
  const message = text(formData, 'message', 2000);
  if (!STAGE_VALUES.includes(stage)) return { error: 'اختاروا المرحلة.' };

  // RLS: only applications to this company's jobs come back.
  const { data: app } = await supabase
    .from('applications').select('id, applicant_id, stage, seen_at, jobs(title)').eq('id', appId).maybeSingle();
  if (!app) return { error: 'الطلب غير موجود.' };

  const admin = createAdminClient();
  const now = new Date().toISOString();
  const { error } = await admin
    .from('applications')
    .update({
      stage, stage_updated_at: now,
      ...(!app.seen_at ? { seen_at: now } : {}),
      ...(message ? { feedback: message } : {}),
    })
    .eq('id', app.id);
  if (error) return { error: 'تعذر الحفظ.' };

  // No email for "seen": it shows on the applicant's page.
  if (stage !== 'seen' && (stage !== app.stage || message)) {
    const { data: cv } = await admin.from('cvs').select('full_name, email').eq('user_id', app.applicant_id).maybeSingle();
    let email = cv?.email ?? null;
    if (!email) email = (await admin.auth.admin.getUserById(app.applicant_id)).data?.user?.email ?? null;
    const jobTitle = (app.jobs as unknown as { title: string } | null)?.title ?? 'الوظيفة';
    if (email) await emailStageUpdate(email, cv?.full_name ?? '', jobTitle, company.name, stageInfo(stage).label, message || null);
  }
  revalidatePath('/company', 'layout');
  return { message: stage === 'seen' ? 'تم الحفظ.' : 'تم التحديث، وانرسل إيميل للمتقدم.' };
}

// Quick stage change from the applicants list (no message).
export async function quickStage(formData: FormData): Promise<void> {
  await setStage(undefined, formData);
}

// Marks a new application as "seen" when the company opens it.
export async function markSeen(appId: string): Promise<void> {
  const { supabase, company, active } = await getMyCompany();
  if (!company || !active) return;
  // RLS: only this company's applications come back.
  const { data: app } = await supabase.from('applications').select('id, stage').eq('id', String(appId).slice(0, 64)).maybeSingle();
  if (!app || app.stage !== 'received') return;
  const admin = createAdminClient();
  const now = new Date().toISOString();
  await admin.from('applications').update({ stage: 'seen', seen_at: now, stage_updated_at: now }).eq('id', app.id).eq('stage', 'received');
}

// Interview evaluation form (only the company sees it).
export async function saveEvaluation(_prev: StageState, formData: FormData): Promise<StageState> {
  const { supabase, company, active } = await getMyCompany();
  if (!company || !active) return { error: 'عقد الشركة غير فعّال.' };
  const appId = text(formData, 'application_id', 64);
  const { data: app } = await supabase.from('applications').select('id').eq('id', appId).maybeSingle();
  if (!app) return { error: 'الطلب غير موجود.' };

  const scores: Record<string, number> = {};
  for (const key of ['technical', 'communication', 'experience', 'fit']) {
    const n = Number(formData.get(`score_${key}`));
    if (n >= 1 && n <= 5) scores[key] = Math.round(n);
  }
  const answers = formData.getAll('answer').map((a) => String(a).trim().slice(0, 1000)).slice(0, 15);
  const rec = text(formData, 'recommendation', 10);
  const { error } = await createAdminClient().from('evaluations').upsert({
    application_id: app.id,
    company_id: company.id,
    scores,
    answers,
    recommendation: ['hire', 'maybe', 'no'].includes(rec) ? rec : null,
    notes: text(formData, 'notes', 3000) || null,
    updated_at: new Date().toISOString(),
  });
  if (error) return { error: 'تعذر حفظ التقييم.' };
  revalidatePath('/company', 'layout');
  return { message: 'تم حفظ التقييم. ما يشوفه إلا أنتم.' };
}

// Company profile + verification request (Hiried Verified).
export async function saveCompanyProfile(_prev: StageState, formData: FormData): Promise<StageState> {
  const { company } = await getMyCompany();
  if (!company) return { error: 'الشركة غير موجودة.' };
  let website = text(formData, 'website', 200);
  if (website && !/^https?:\/\//i.test(website)) website = `https://${website}`;
  if (website && !/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(website)) return { error: 'رابط الموقع غير صحيح.' };
  const cr = text(formData, 'cr_number', 20).replace(/[^\d]/g, '');
  if (cr && cr.length !== 10) return { error: 'رقم السجل التجاري ١٠ أرقام.' };
  const wantsVerify = formData.get('request_verification') === 'on';

  const { error } = await createAdminClient()
    .from('companies')
    .update({
      description: text(formData, 'description', 1500) || null,
      website: website || null,
      city: text(formData, 'city', 60) || null,
      cr_number: cr || null,
      ...(wantsVerify && cr && !company.verified_at ? { verification_requested_at: new Date().toISOString() } : {}),
    })
    .eq('id', company.id);
  if (error) return { error: 'تعذر الحفظ.' };
  revalidatePath('/company');
  if (wantsVerify && !cr) return { error: 'تم الحفظ. للتوثيق اكتبوا رقم السجل التجاري.' };
  return { message: wantsVerify && !company.verified_at ? 'تم الحفظ، ووصل طلب التوثيق لإدارة Hiried.' : 'تم الحفظ.' };
}

export async function saveLogo(url: string): Promise<{ error?: string }> {
  const { user, supabase, company } = await getMyCompany();
  if (!company) return { error: 'الشركة غير موجودة.' };
  if (!isOwnStorageUrl(url, 'logos', user.id)) return { error: 'رابط الشعار غير صالح.' };
  const { error } = await supabase.from('companies').update({ logo_url: url }).eq('id', company.id);
  return error ? { error: 'تعذر حفظ الشعار.' } : {};
}
