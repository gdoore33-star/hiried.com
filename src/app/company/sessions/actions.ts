'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getMyCompany } from '@/lib/company';
import { createAdminClient } from '@/lib/supabase/admin';
import { createSessionRoom, deleteRoom, hasDailyKey } from '@/lib/daily';
import { cancelScheduledEmail } from '@/lib/email';
import { emailSessionCancelled, emailSessionInvite, scheduleSessionReminder } from '@/lib/emails';

export type SessionState = { error?: string; message?: string } | undefined;

const DAY = 24 * 60 * 60 * 1000;

function riyadh(date: string, time: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const d = new Date(`${date}T${time}:00+03:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

// The company sets an interview day and hours for a job.
export async function createSession(_prev: SessionState, formData: FormData): Promise<SessionState> {
  const { supabase, company, active } = await getMyCompany();
  if (!company || !active) return { error: 'عقد الشركة غير فعّال.' };
  if (!hasDailyKey()) return { error: 'خدمة الفيديو غير مربوطة.' };

  const jobId = String(formData.get('job_id') ?? '').slice(0, 64);
  const date = String(formData.get('date') ?? '');
  const start = riyadh(date, String(formData.get('from') ?? ''));
  const end = riyadh(date, String(formData.get('to') ?? ''));
  if (!start || !end) return { error: 'اختاروا اليوم ووقت البداية والنهاية.' };
  if (end <= start) return { error: 'وقت النهاية لازم يكون بعد البداية.' };
  if (end.getTime() - start.getTime() > 12 * 3600000) return { error: 'الجلسة ما تزيد عن ١٢ ساعة.' };
  if (start.getTime() < Date.now() + 10 * 60000) return { error: 'البداية لازم تكون بعد ١٠ دقائق على الأقل.' };
  if (start.getTime() > Date.now() + 30 * DAY) return { error: 'الموعد لازم يكون خلال ٣٠ يوم.' };

  // RLS: only this company's jobs come back.
  const { data: job } = await supabase.from('jobs').select('id').eq('id', jobId).eq('company_id', company.id).maybeSingle();
  if (!job) return { error: 'الوظيفة غير موجودة.' };

  const room = await createSessionRoom(start, end);
  if (!room) return { error: 'تعذر إنشاء غرفة الفيديو. حاولوا مرة ثانية.' };
  const { data: session, error } = await createAdminClient()
    .from('interview_sessions')
    .insert({ job_id: job.id, company_id: company.id, starts_at: start.toISOString(), ends_at: end.toISOString(), room_name: room.name, room_url: room.url })
    .select('id').single();
  if (error || !session) {
    await deleteRoom(room.name);
    return { error: 'تعذر حفظ الجلسة.' };
  }
  redirect(`/company/sessions/${session.id}`);
}

async function loadSession(sessionId: string) {
  const { company, active } = await getMyCompany();
  if (!company || !active) return null;
  const admin = createAdminClient();
  const { data: session } = await admin
    .from('interview_sessions')
    .select('id, job_id, starts_at, ends_at, room_name, status, jobs(title)')
    .eq('id', sessionId).eq('company_id', company.id).maybeSingle();
  if (!session) return null;
  return { company, admin, session, jobTitle: (session.jobs as unknown as { title: string } | null)?.title ?? 'الوظيفة' };
}

// Invite the chosen applicants: email + reminder, and Hiried Track stage.
export async function inviteToSession(_prev: SessionState, formData: FormData): Promise<SessionState> {
  const ctx = await loadSession(String(formData.get('session_id') ?? '').slice(0, 64));
  if (!ctx || ctx.session.status !== 'scheduled') return { error: 'الجلسة غير موجودة.' };
  const { admin, session, company, jobTitle } = ctx;
  const ids = formData.getAll('application_id').map((x) => String(x).slice(0, 64)).slice(0, 100);
  if (!ids.length) return { error: 'اختاروا متقدم واحد على الأقل.' };

  const { data: apps } = await admin.from('applications').select('id, applicant_id').in('id', ids).eq('job_id', session.job_id);
  const { data: existing } = await admin.from('session_invites').select('application_id, position').eq('session_id', session.id);
  const already = new Set((existing ?? []).map((e) => e.application_id));
  let position = Math.max(0, ...(existing ?? []).map((e) => e.position));
  const start = new Date(session.starts_at);
  const end = new Date(session.ends_at);
  let sent = 0;

  for (const app of apps ?? []) {
    if (already.has(app.id)) continue;
    position += 1;
    const { data: cv } = await admin.from('cvs').select('full_name, email').eq('user_id', app.applicant_id).maybeSingle();
    const email = cv?.email ?? (await admin.auth.admin.getUserById(app.applicant_id)).data?.user?.email ?? null;
    const mail = { to: email ?? '', name: cv?.full_name ?? '', jobTitle, companyName: company.name, start, end, sessionId: session.id };
    let reminderId: string | null = null;
    if (email) {
      await emailSessionInvite(mail);
      reminderId = await scheduleSessionReminder(mail);
      sent++;
    }
    await admin.from('session_invites').insert({
      session_id: session.id, application_id: app.id, applicant_id: app.applicant_id, position, reminder_email_id: reminderId,
    });
    const now = new Date().toISOString();
    await admin.from('applications').update({ stage: 'interview_scheduled', stage_updated_at: now }).eq('id', app.id);
    await admin.from('applications').update({ seen_at: now }).eq('id', app.id).is('seen_at', null);
  }
  revalidatePath(`/company/sessions/${session.id}`);
  return { message: `تمت دعوة ${sent} متقدمين، ووصلهم الموعد بالإيميل.` };
}

export async function setInviteStatus(formData: FormData): Promise<void> {
  const ctx = await loadSession(String(formData.get('session_id') ?? '').slice(0, 64));
  if (!ctx) return;
  const status = String(formData.get('status') ?? '');
  if (!['invited', 'done', 'no_show'].includes(status)) return;
  await ctx.admin.from('session_invites').update({ status })
    .eq('id', String(formData.get('invite_id') ?? '').slice(0, 64)).eq('session_id', ctx.session.id);
  revalidatePath(`/company/sessions/${ctx.session.id}`);
}

export async function cancelSession(formData: FormData): Promise<void> {
  const ctx = await loadSession(String(formData.get('session_id') ?? '').slice(0, 64));
  if (!ctx || ctx.session.status !== 'scheduled') return;
  const { admin, session, jobTitle } = ctx;
  await admin.from('interview_sessions').update({ status: 'cancelled' }).eq('id', session.id);
  await deleteRoom(session.room_name);
  const { data: invites } = await admin.from('session_invites').select('applicant_id, application_id, reminder_email_id').eq('session_id', session.id);
  for (const inv of invites ?? []) {
    if (inv.reminder_email_id) await cancelScheduledEmail(inv.reminder_email_id);
    const { data: cv } = await admin.from('cvs').select('email').eq('user_id', inv.applicant_id).maybeSingle();
    if (cv?.email) await emailSessionCancelled(cv.email, jobTitle, new Date(session.starts_at));
    await admin.from('applications').update({ stage: 'shortlisted', stage_updated_at: new Date().toISOString() })
      .eq('id', inv.application_id).eq('stage', 'interview_scheduled');
  }
  redirect(`/company/jobs/${session.job_id}`);
}
