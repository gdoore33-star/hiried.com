'use server';

import { createClient } from '@/lib/supabase/server';
import { REPORT_REASONS } from '@/lib/jobs';
import { getT } from '@/lib/i18n/server';

export type ReportState = { error?: string; message?: string } | undefined;

// Hiried Verified: anyone signed in can report a fake or misleading job.
export async function reportJob(_prev: ReportState, formData: FormData): Promise<ReportState> {
  const { t } = await getT();
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: t('err.reportLogin') };
  const jobId = String(formData.get('job_id') ?? '').slice(0, 64);
  const reason = String(formData.get('reason') ?? '');
  if (!REPORT_REASONS.some((r) => r.value === reason)) return { error: t('err.reportReason') };
  const details = String(formData.get('details') ?? '').trim().slice(0, 1000);
  const { error } = await supabase.from('job_reports').insert({ job_id: jobId, reporter_id: data.user.id, reason, details: details || null });
  if (error) return { error: t('err.reportFailed') };
  return { message: t('rep.thanks') };
}
