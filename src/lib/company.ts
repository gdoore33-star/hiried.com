import 'server-only';
import { requireRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { nowMs } from '@/lib/codes';

export type CompanyInfo = {
  id: string;
  name: string;
  status: string;
  access_expires_at: string | null;
  logo_url: string | null;
  description: string | null;
  website: string | null;
  city: string | null;
  cr_number: string | null;
  email: string | null;
  verified_at: string | null;
  verification_requested_at: string | null;
};

// The signed-in company and whether its contract is active right now.
export async function getMyCompany() {
  const user = await requireRole('company');
  const supabase = await createClient();
  // Read with the server key: users can't read contract dates or the CR
  // number of companies (sql/008). The user was checked just above.
  const { data } = await createAdminClient()
    .from('companies')
    .select('id, name, status, access_expires_at, logo_url, description, website, city, cr_number, email, verified_at, verification_requested_at')
    .eq('owner_id', user.id)
    .maybeSingle();
  const company = data as CompanyInfo | null;
  const expires = company?.access_expires_at ? new Date(company.access_expires_at).getTime() : 0;
  const active = company?.status === 'approved' && expires > nowMs();
  return { user, supabase, company, active };
}

// Arabic labels for application statuses (unknown ones show as they are).
export const STATUS_LABELS: Record<string, string> = {
  received: 'تم الاستلام', submitted: 'تم الاستلام', pending: 'تم الاستلام', new: 'تم الاستلام',
  reviewing: 'قيد المراجعة', under_review: 'قيد المراجعة', in_review: 'قيد المراجعة',
  interview: 'مقابلة', interviewing: 'مقابلة',
  accepted: 'مقبول', hired: 'مقبول', offer: 'مقبول',
  rejected: 'مرفوض', declined: 'مرفوض',
};

export const JOB_TYPES = ['دوام كامل', 'دوام جزئي', 'عن بُعد', 'هجين', 'تدريب', 'عقد مؤقت'];
