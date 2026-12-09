'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth';
import { cleanCv } from '@/lib/cv';

export type SaveState = { error?: string } | undefined;
export type ApplyState = { error?: string; done?: boolean; needsLogin?: boolean; needsCv?: boolean } | undefined;

export async function saveCv(_prev: SaveState, formData: FormData): Promise<SaveState> {
  const user = await requireRole('applicant');
  let parsed: unknown;
  try {
    parsed = JSON.parse(String(formData.get('payload') ?? '{}'));
  } catch {
    return { error: 'تعذر قراءة البيانات.' };
  }
  const cv = cleanCv(parsed);
  if (cv.full_name.length < 2) return { error: 'اكتب اسمك الكامل.' };
  if (cv.experience.length === 0 && cv.education.length === 0) {
    return { error: 'أضف شهادة أو خبرة وحدة على الأقل.' };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from('cvs')
    .upsert({ user_id: user.id, ...cv, updated_at: new Date().toISOString() });
  if (error) return { error: 'تعذر حفظ السيرة. حاول مرة أخرى.' };

  redirect('/account/cv');
}

// Apply to a job with the applicant's saved CV. No ID number is asked here.
export async function applyToJob(_prev: ApplyState, formData: FormData): Promise<ApplyState> {
  const jobId = String(formData.get('job_id') ?? '').slice(0, 64);
  const consent = formData.get('consent') === 'on';

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return { needsLogin: true };

  const { data: cv } = await supabase.from('cvs').select('user_id').eq('user_id', user.id).maybeSingle();
  if (!cv) return { needsCv: true };

  if (!consent) return { error: 'لازم توافق على مشاركة بياناتك مع الشركة عشان نرسل طلبك.' };

  const { error } = await supabase
    .from('applications')
    .insert({ job_id: jobId, applicant_id: user.id, consent_given: true });
  if (error) {
    if (error.code === '23505') return { error: 'قدّمت على هالوظيفة من قبل. تقدر تتابع طلبك من حسابك.' };
    return { error: 'تعذر إرسال الطلب. حاول مرة أخرى.' };
  }
  return { done: true };
}
