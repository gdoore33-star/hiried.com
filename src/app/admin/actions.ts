'use server';

import { refresh } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { addDays, generateCode, hashCode } from '@/lib/codes';

export type AdminState = { error?: string; message?: string; code?: string; companyName?: string } | undefined;

const ALLOWED_DAYS = [7, 30, 90, 180, 365];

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
  refresh();
  return { code, companyName: req.company_name };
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
  const { data: company } = await admin.from('companies').select('access_expires_at').eq('id', companyId).maybeSingle();
  if (!company) return { error: 'الشركة غير موجودة.' };

  const current = company.access_expires_at ? new Date(company.access_expires_at) : new Date(0);
  const base = current > new Date() ? current : new Date();
  const { error } = await admin
    .from('companies')
    .update({ access_expires_at: addDays(base, period).toISOString(), status: 'approved' })
    .eq('id', companyId);
  if (error) return { error: 'تعذر التمديد.' };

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
  const { data: company } = await admin.from('companies').select('owner_id, name').eq('id', companyId).maybeSingle();
  if (!company) return { error: 'الشركة غير موجودة.' };

  const code = generateCode();
  const { error: pwError } = await admin.auth.admin.updateUserById(company.owner_id, { password: code });
  if (pwError) return { error: 'تعذر تغيير الكود.' };
  await admin.from('companies').update({ access_code_hash: hashCode(code) }).eq('id', companyId);

  refresh();
  return { code, companyName: company.name };
}
