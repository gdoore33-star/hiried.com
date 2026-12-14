'use server';

import { revalidatePath } from 'next/cache';
import { getMyCompany } from '@/lib/company';
import { createAdminClient } from '@/lib/supabase/admin';
import { createRoom, deleteRoom, hasDailyKey } from '@/lib/daily';
import { cancelScheduledEmail } from '@/lib/email';
import { emailInterviewCancelled, emailInterviewScheduled, scheduleInterviewReminder } from '@/lib/emails';

export type InterviewState = { error?: string; message?: string } | undefined;

const DURATIONS = [30, 45, 60];
const DAY = 24 * 60 * 60 * 1000;

// "2026-12-15T14:30" typed in Riyadh time → Date.
function parseRiyadh(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const d = new Date(`${value}:00+03:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function scheduleInterview(_prev: InterviewState, formData: FormData): Promise<InterviewState> {
  const { supabase, company, active } = await getMyCompany();
  if (!company || !active) return { error: 'عقد الشركة غير فعّال.' };
  if (!hasDailyKey()) return { error: 'خدمة الفيديو لسه ما انربطت (DAILY_API_KEY). تواصلوا مع إدارة Hiried.' };

  const applicationId = String(formData.get('application_id') ?? '').slice(0, 64);
  const when = parseRiyadh(String(formData.get('when') ?? ''));
  const duration = Number(formData.get('duration'));
  if (!when) return { error: 'اختاروا التاريخ والوقت.' };
  if (!DURATIONS.includes(duration)) return { error: 'اختاروا مدة المقابلة.' };
  if (when.getTime() < Date.now() + 10 * 60 * 1000) return { error: 'الموعد لازم يكون بعد ١٠ دقائق على الأقل.' };
  if (when.getTime() > Date.now() + 30 * DAY) return { error: 'الموعد لازم يكون خلال ٣٠ يوم.' };

  // RLS: only applications to this company's jobs come back.
  const { data: app } = await supabase
    .from('applications')
    .select('id, applicant_id, jobs(title)')
    .eq('id', applicationId)
    .maybeSingle();
  if (!app) return { error: 'الطلب غير موجود.' };
  const jobTitle = (app.jobs as unknown as { title: string } | null)?.title ?? 'الوظيفة';

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from('interviews').select('id').eq('application_id', app.id).eq('status', 'scheduled')
    .gt('scheduled_at', new Date().toISOString()).maybeSingle();
  if (existing) return { error: 'فيه مقابلة مجدولة لهذا المتقدم. ألغوها أول إذا تبون موعد جديد.' };

  const room = await createRoom(when, duration);
  if (!room) return { error: 'تعذر إنشاء غرفة الفيديو. حاولوا مرة أخرى.' };

  const { data: inserted, error } = await admin
    .from('interviews')
    .insert({
      application_id: app.id, company_id: company.id, applicant_id: app.applicant_id,
      scheduled_at: when.toISOString(), duration_minutes: duration, room_name: room.name, room_url: room.url,
    })
    .select('id')
    .single();
  if (error || !inserted) {
    await deleteRoom(room.name);
    return { error: 'تعذر حفظ المقابلة.' };
  }

  // Hiried Track: the interview email below tells the applicant, so no extra one.
  const now = new Date().toISOString();
  await admin.from('applications').update({ stage: 'interview_scheduled', stage_updated_at: now }).eq('id', app.id);
  await admin.from('applications').update({ seen_at: now }).eq('id', app.id).is('seen_at', null);

  // Emails: confirmation now + reminder 30 minutes before, to both sides.
  const [{ data: cv }, { data: comp }] = await Promise.all([
    admin.from('cvs').select('full_name, email').eq('user_id', app.applicant_id).maybeSingle(),
    admin.from('companies').select('email').eq('id', company.id).maybeSingle(),
  ]);
  let applicantEmail = cv?.email ?? null;
  if (!applicantEmail) {
    const { data: u } = await admin.auth.admin.getUserById(app.applicant_id);
    applicantEmail = u?.user?.email ?? null;
  }
  const base = { name: cv?.full_name ?? 'المتقدم', jobTitle, companyName: company.name, when, interviewId: inserted.id };
  const reminderIds: string[] = [];
  if (applicantEmail) {
    await emailInterviewScheduled({ ...base, to: applicantEmail });
    const id = await scheduleInterviewReminder({ ...base, to: applicantEmail });
    if (id) reminderIds.push(id);
  }
  if (comp?.email) {
    await emailInterviewScheduled({ ...base, to: comp.email }, true);
    const id = await scheduleInterviewReminder({ ...base, to: comp.email }, true);
    if (id) reminderIds.push(id);
  }
  if (reminderIds.length) await admin.from('interviews').update({ reminder_email_ids: reminderIds }).eq('id', inserted.id);

  revalidatePath('/company', 'layout');
  return { message: 'تم تحديد المقابلة، وانرسل الموعد للمتقدم بالإيميل.' };
}

export async function cancelInterview(formData: FormData): Promise<void> {
  const { company, active } = await getMyCompany();
  if (!company || !active) return;
  const id = String(formData.get('interview_id') ?? '').slice(0, 64);

  const admin = createAdminClient();
  const { data: iv } = await admin
    .from('interviews')
    .select('id, application_id, room_name, scheduled_at, applicant_id, reminder_email_ids, status, applications(jobs(title))')
    .eq('id', id).eq('company_id', company.id).maybeSingle();
  if (!iv || iv.status !== 'scheduled') return;

  await admin.from('interviews').update({ status: 'cancelled' }).eq('id', iv.id);
  await admin.from('applications').update({ stage: 'shortlisted', stage_updated_at: new Date().toISOString() })
    .eq('id', iv.application_id).eq('stage', 'interview_scheduled');
  await deleteRoom(iv.room_name);
  await Promise.all((iv.reminder_email_ids ?? []).map((rid: string) => cancelScheduledEmail(rid)));

  const { data: cv } = await admin.from('cvs').select('email').eq('user_id', iv.applicant_id).maybeSingle();
  const jobTitle = (iv.applications as unknown as { jobs: { title: string } | null } | null)?.jobs?.title ?? 'الوظيفة';
  if (cv?.email) await emailInterviewCancelled(cv.email, jobTitle, new Date(iv.scheduled_at));

  revalidatePath('/company', 'layout');
}
