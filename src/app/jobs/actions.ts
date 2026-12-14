'use server';

import { createClient } from '@/lib/supabase/server';
import { REPORT_REASONS } from '@/lib/jobs';

export type ReportState = { error?: string; message?: string } | undefined;

// Hiried Verified: anyone signed in can report a fake or misleading job.
export async function reportJob(_prev: ReportState, formData: FormData): Promise<ReportState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: 'سجّل دخولك عشان ترسل البلاغ.' };
  const jobId = String(formData.get('job_id') ?? '').slice(0, 64);
  const reason = String(formData.get('reason') ?? '');
  if (!REPORT_REASONS.some((r) => r.value === reason)) return { error: 'اختر سبب البلاغ.' };
  const details = String(formData.get('details') ?? '').trim().slice(0, 1000);
  const { error } = await supabase.from('job_reports').insert({ job_id: jobId, reporter_id: data.user.id, reason, details: details || null });
  if (error) return { error: 'تعذر إرسال البلاغ.' };
  return { message: 'شكراً، وصل بلاغك لإدارة Hiried وبنراجعه.' };
}
