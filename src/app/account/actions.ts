'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth';
import { cleanCv } from '@/lib/cv';
import { isOwnStorageUrl } from '@/lib/storage-url';
import { emailApplicationReceived } from '@/lib/emails';
import { computeMatch, MIN_MATCH } from '@/lib/match';
import { createAdminClient } from '@/lib/supabase/admin';
import { deleteRoom } from '@/lib/daily';
import { cancelScheduledEmail } from '@/lib/email';

export type SaveState = { error?: string } | undefined;
export type ApplyState = { error?: string; gaps?: string[]; done?: boolean; needsLogin?: boolean; needsCv?: boolean } | undefined;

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
    .upsert({ user_id: user.id, ...cv, email: user.email, updated_at: new Date().toISOString() });
  if (error) return { error: 'تعذر حفظ السيرة. حاول مرة أخرى.' };

  redirect('/account/cv');
}

// Apply to a job with the applicant's saved CV. No ID number is asked here.
export async function applyToJob(_prev: ApplyState, formData: FormData): Promise<ApplyState> {
  const jobId = String(formData.get('job_id') ?? '').slice(0, 64);
  const consent = formData.get('consent') === 'on';
  const challengeAnswer = String(formData.get('challenge_answer') ?? '').trim().slice(0, 4000);

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return { needsLogin: true };

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (profile?.role && profile.role !== 'applicant') {
    return { error: 'التقديم على الوظائف للمتقدمين بس. حسابك حساب شركة أو أدمن.' };
  }

  const { data: cvRow } = await supabase.from('cvs').select('*').eq('user_id', user.id).maybeSingle();
  if (!cvRow) return { needsCv: true };

  if (!consent) return { error: 'لازم توافق على مشاركة بياناتك مع الشركة عشان نرسل طلبك.' };

  // Hiried Match at apply time: below 30% the application is refused, with the reasons.
  const { data: jobReq } = await supabase
    .from('jobs').select('id, title, city, job_type, education, skills, experience_years, is_open').eq('id', jobId).maybeSingle();
  if (!jobReq || !jobReq.is_open) return { error: 'الوظيفة غير متاحة.' };
  const cvForMatch = { ...cleanCv(cvRow), years_experience: (cvRow as { years_experience?: number | null }).years_experience ?? null };
  const match = computeMatch(jobReq, cvForMatch);
  const hasRequirements = !!(jobReq.education || jobReq.experience_years || (jobReq.skills ?? []).length);
  if (hasRequirements && match.score < MIN_MATCH) {
    return {
      error: `ملفك يطابق متطلبات هذي الوظيفة بنسبة ${match.score}٪ بس، والحد الأدنى للتقديم ${MIN_MATCH}٪.`,
      gaps: match.gaps,
    };
  }

  // Inserted by the server (applicants can't insert directly since sql/010).
  const { error } = await createAdminClient()
    .from('applications')
    .insert({
      job_id: jobReq.id, applicant_id: user.id, consent_given: true,
      challenge_answer: challengeAnswer || null, match_score: match.score,
    });
  if (error) {
    if (error.code === '23505') return { error: 'قدّمت على هالوظيفة من قبل. تقدر تتابع طلبك من حسابك.' };
    return { error: 'تعذر إرسال الطلب. حاول مرة أخرى.' };
  }

  if (user.email) {
    const { data: job } = await supabase.from('jobs').select('title, companies(name)').eq('id', jobId).maybeSingle();
    const companyName = (job?.companies as unknown as { name: string } | null)?.name;
    await emailApplicationReceived(user.email, cvRow?.full_name ?? '', job?.title ?? 'الوظيفة', companyName);
  }
  return { done: true };
}

export async function saveAvatar(url: string): Promise<{ error?: string }> {
  const user = await requireRole('applicant');
  if (!isOwnStorageUrl(url, 'avatars', user.id)) return { error: 'رابط الصورة غير صالح.' };
  const supabase = await createClient();
  const { error } = await supabase.from('profiles').update({ avatar_url: url }).eq('id', user.id);
  return error ? { error: 'تعذر حفظ الصورة.' } : {};
}

// Deletes the applicant's account and all their data (privacy right).
export async function deleteMyAccount(_prev: SaveState, formData: FormData): Promise<SaveState> {
  const user = await requireRole('applicant');
  if (String(formData.get('confirm') ?? '').trim() !== 'احذف') return { error: 'اكتب كلمة: احذف' };
  const admin = createAdminClient();

  // Rooms of upcoming interviews and their scheduled reminders.
  const { data: ivs } = await admin.from('interviews').select('room_name, reminder_email_ids, status').eq('applicant_id', user.id);
  for (const iv of ivs ?? []) {
    if (iv.status !== 'scheduled') continue;
    await deleteRoom(iv.room_name);
    await Promise.all((iv.reminder_email_ids ?? []).map((id: string) => cancelScheduledEmail(id)));
  }

  // Photos in the avatars folder.
  const { data: files } = await admin.storage.from('avatars').list(user.id);
  if (files?.length) await admin.storage.from('avatars').remove(files.map((f) => `${user.id}/${f.name}`));

  await admin.from('interviews').delete().eq('applicant_id', user.id);
  await admin.from('applications').delete().eq('applicant_id', user.id);
  await admin.from('saved_jobs').delete().eq('user_id', user.id);
  await admin.from('cvs').delete().eq('user_id', user.id);
  await admin.from('profiles').delete().eq('id', user.id);
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return { error: 'تعذر حذف الحساب. راسلنا على info@hiried.com' };

  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/?deleted=1');
}
