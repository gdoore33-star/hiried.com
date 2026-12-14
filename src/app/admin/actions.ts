'use server';

import { refresh } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { addDays, generateCode, hashCode } from '@/lib/codes';
import { emailCompanyCode, emailContractExtended } from '@/lib/emails';

export type AdminState = { error?: string; message?: string; code?: string; companyName?: string; emailed?: boolean } | undefined;

const ALLOWED_DAYS = [30, 90, 180, 365];

function days(formData: FormData): number | null {
  const n = Number(formData.get('days'));
  return ALLOWED_DAYS.includes(n) ? n : null;
}

function id(formData: FormData, key: string): string {
  return String(formData.get(key) ?? '').slice(0, 64);
}

// Approve a contract request: creates the company account and its code.
// The code is shown to the admin once, to send to the company.
export async function approveRequest(_prev: AdminState, formData: FormData): Promise<AdminState> {
  await requireRole('admin');
  const requestId = id(formData, 'request_id');
  const period = days(formData);
  if (!period) return { error: 'اختاروا مدة العقد.' };

  const admin = createAdminClient();
  const { data: req } = await admin
    .from('company_requests')
    .select('id, company_name, email, status')
    .eq('id', requestId)
    .maybeSingle();
  if (!req || req.status !== 'new') return { error: 'الطلب غير موجود أو تمت معالجته.' };

  const code = generateCode();
  const { data: created, error: userError } = await admin.auth.admin.createUser({
    email: req.email,
    password: code,
    email_confirm: true,
    app_metadata: { hiried_role: 'company' },
    user_metadata: { full_name: req.company_name },
  });
  if (userError || !created.user) {
    const exists = userError?.code === 'email_exists' || /already/i.test(userError?.message ?? '');
    return { error: exists ? 'هذا الإيميل مسجّل من قبل في المنصة.' : 'تعذر إنشاء حساب الشركة.' };
  }

  // The sign-up trigger runs before app_metadata is saved, so it makes an
  // applicant profile. Set the company role here with the secret key.
  const { error: roleError } = await admin
    .from('profiles')
    .upsert({ id: created.user.id, role: 'company', full_name: req.company_name.slice(0, 100) });
  if (roleError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return { error: 'تعذر إنشاء حساب الشركة.' };
  }

  const now = new Date();
  const { error: companyError } = await admin.from('companies').insert({
    owner_id: created.user.id,
    name: req.company_name,
    email: req.email,
    status: 'approved',
    access_code_hash: hashCode(code),
    access_expires_at: addDays(now, period).toISOString(),
    approved_at: now.toISOString(),
  });
  if (companyError) {
    await admin.auth.admin.deleteUser(created.user.id); // undo, so it can be retried
    return { error: 'تعذر حفظ الشركة. حاولوا مرة أخرى.' };
  }

  await admin.from('company_requests').update({ status: 'approved', handled_at: now.toISOString() }).eq('id', req.id);
  const emailed = await emailCompanyCode(req.email, req.company_name, code, addDays(now, period), 'approved');
  refresh();
  return { code, companyName: req.company_name, emailed };
}

export async function rejectRequest(formData: FormData): Promise<void> {
  await requireRole('admin');
  const admin = createAdminClient();
  await admin
    .from('company_requests')
    .update({ status: 'rejected', handled_at: new Date().toISOString() })
    .eq('id', id(formData, 'request_id'))
    .eq('status', 'new');
  refresh();
}

// Adds days to the contract, counted from today if it has already ended.
export async function extendCompany(_prev: AdminState, formData: FormData): Promise<AdminState> {
  await requireRole('admin');
  const period = days(formData);
  if (!period) return { error: 'اختاروا المدة.' };

  const admin = createAdminClient();
  const companyId = id(formData, 'company_id');
  const { data: company } = await admin.from('companies').select('access_expires_at, name, email').eq('id', companyId).maybeSingle();
  if (!company) return { error: 'الشركة غير موجودة.' };

  const current = company.access_expires_at ? new Date(company.access_expires_at) : new Date(0);
  const base = current > new Date() ? current : new Date();
  const newExpiry = addDays(base, period);
  const { error } = await admin
    .from('companies')
    .update({ access_expires_at: newExpiry.toISOString(), status: 'approved', reminder_7_sent_at: null, reminder_3_sent_at: null })
    .eq('id', companyId);
  if (error) return { error: 'تعذر التمديد.' };
  if (company.email) await emailContractExtended(company.email, company.name, newExpiry);

  refresh();
  return { message: `تم التمديد ${period} يوم.` };
}

export async function setCompanySuspended(formData: FormData): Promise<void> {
  await requireRole('admin');
  const suspend = formData.get('suspend') === '1';
  const admin = createAdminClient();
  await admin
    .from('companies')
    .update({ status: suspend ? 'suspended' : 'approved' })
    .eq('id', id(formData, 'company_id'));
  refresh();
}

// New code for a company (the old one stops working at once).
export async function regenerateCode(_prev: AdminState, formData: FormData): Promise<AdminState> {
  await requireRole('admin');
  const admin = createAdminClient();
  const companyId = id(formData, 'company_id');
  const { data: company } = await admin.from('companies').select('owner_id, name, email, access_expires_at').eq('id', companyId).maybeSingle();
  if (!company) return { error: 'الشركة غير موجودة.' };

  const code = generateCode();
  const { error: pwError } = await admin.auth.admin.updateUserById(company.owner_id, { password: code });
  if (pwError) return { error: 'تعذر تغيير الكود.' };
  await admin.from('companies').update({ access_code_hash: hashCode(code) }).eq('id', companyId);
  const emailed = company.email && company.access_expires_at
    ? await emailCompanyCode(company.email, company.name, code, new Date(company.access_expires_at), 'new_code')
    : false;

  refresh();
  return { code, companyName: company.name, emailed };
}

// --- Hiried Verified ----------------------------------------------------------

export async function setCompanyVerified(formData: FormData): Promise<void> {
  await requireRole('admin');
  const verify = formData.get('verify') === '1';
  await createAdminClient()
    .from('companies')
    .update(verify ? { verified_at: new Date().toISOString() } : { verified_at: null, verification_requested_at: null })
    .eq('id', id(formData, 'company_id'));
  refresh();
}

// Reports of fake jobs: close the job, or dismiss the report.
export async function handleReport(formData: FormData): Promise<void> {
  await requireRole('admin');
  const admin = createAdminClient();
  const reportId = id(formData, 'report_id');
  const { data: report } = await admin.from('job_reports').select('id, job_id').eq('id', reportId).maybeSingle();
  if (!report) return;
  if (formData.get('close_job') === '1') {
    await admin.from('jobs').update({ is_open: false }).eq('id', report.job_id);
    await admin.from('job_reports').update({ status: 'closed' }).eq('job_id', report.job_id).eq('status', 'new');
  } else {
    await admin.from('job_reports').update({ status: 'closed' }).eq('id', report.id);
  }
  refresh();
}
