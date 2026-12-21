import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getMyCompany } from '@/lib/company';
import { cleanCv } from '@/lib/cv';
import { computeMatch, tierOf } from '@/lib/match';
import { meetingToken } from '@/lib/daily';
import { nowMs } from '@/lib/codes';
import { fmtDateTimeAr } from '@/lib/email';
import { CompanyShell, card } from '../../ui';
import { cancelSession, setInviteStatus } from '../actions';
import { InviteForm } from '../session-forms';

const STATUS: Record<string, string> = { invited: 'ينتظر', done: 'تمت المقابلة', no_show: 'ما حضر' };

async function Session({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, company, active } = await getMyCompany();
  if (!company || !active) notFound();

  const { data: session } = await supabase
    .from('interview_sessions')
    .select('id, job_id, starts_at, ends_at, room_name, room_url, status, jobs(title, city, job_type, education, skills, experience_years)')
    .eq('id', id).maybeSingle();
  if (!session) notFound();
  const job = session.jobs as unknown as { title: string; city: string | null; job_type: string | null; education: string | null; skills: string[] | null; experience_years: number | null };

  const [{ data: invitesData }, { data: appsData }] = await Promise.all([
    supabase.from('session_invites').select('id, application_id, applicant_id, position, status').eq('session_id', id).order('position'),
    supabase.from('applications').select('id, applicant_id, stage').eq('job_id', session.job_id),
  ]);
  const apps = appsData ?? [];
  const ids = apps.map((a) => a.applicant_id);
  const { data: cvsData } = ids.length ? await supabase.from('cvs').select('*').in('user_id', ids) : { data: [] };
  const cvs = new Map(((cvsData ?? []) as Record<string, unknown>[]).map((c) => [c.user_id as string, { ...cleanCv(c), years_experience: c.years_experience as number | null }]));
  const score = (applicantId: string) => computeMatch(job, cvs.get(applicantId) ?? null).score;
  const invites = invitesData ?? [];
  const invited = new Set(invites.map((i) => i.application_id));
  const candidates = apps
    .filter((a) => !invited.has(a.id) && a.stage !== 'rejected')
    .map((a) => ({ id: a.id, name: cvs.get(a.applicant_id)?.full_name ?? 'متقدم', score: score(a.applicant_id), tier: tierOf(score(a.applicant_id)) }))
    .sort((x, y) => y.score - x.score);

  const start = new Date(session.starts_at);
  const end = new Date(session.ends_at);
  const now = nowMs();
  const open = session.status === 'scheduled' && now >= start.getTime() - 15 * 60000 && now <= end.getTime() + 3600000;
  const token = open ? await meetingToken(session.room_name, `${company.name} · HR`, true, Math.floor(end.getTime() / 1000) + 3600) : null;
  const endTime = end.toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Riyadh' });

  return (
    <div className="space-y-6">
      <Link href={`/company/jobs/${session.job_id}`} className="text-muted hover:text-ink">← {job.title}</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">يوم المقابلات</h1>
          <p className="mt-1 text-muted">{fmtDateTimeAr(start)} حتى {endTime}</p>
        </div>
        {session.status === 'scheduled' && (
          <form action={cancelSession}>
            <input type="hidden" name="session_id" value={session.id} />
            <button className="rounded-full border border-[#FECACA] px-5 py-2.5 text-sm text-[#BE123C] hover:bg-[#FEF2F2]">ألغِ الجلسة</button>
          </form>
        )}
      </div>

      {session.status === 'cancelled' && <p className="rounded-2xl bg-[#FEF2F2] p-4 text-[#BE123C]">هذي الجلسة ملغاة.</p>}

      {open && token && (
        <section className={card}>
          <h2 className="text-xl font-bold">غرفة المقابلة</h2>
          <p className="mb-3 mt-1 text-sm text-muted">
            المتقدمون ينتظرون في صالة الانتظار. لما يطلبون الدخول تطلع لكم رسالة: اضغطوا <b>Allow / سماح</b> للي عليه الدور، وبعد ما تخلصون أخرجوه وأدخلوا اللي بعده.
          </p>
          <iframe title="غرفة المقابلة" src={`${session.room_url}?t=${encodeURIComponent(token)}`}
            allow="camera; microphone; fullscreen; display-capture; autoplay" className="h-[70vh] w-full rounded-2xl border-0 bg-ink" />
        </section>
      )}
      {!open && session.status === 'scheduled' && now < start.getTime() && (
        <p className="rounded-2xl bg-sky p-4 text-sky-ink">الغرفة تفتح قبل البداية بـ ١٥ دقيقة، وتطلع هنا.</p>
      )}

      <section className={card}>
        <h2 className="mb-4 text-xl font-bold">الدور ({invites.length.toLocaleString('ar-SA')})</h2>
        {invites.length === 0 && <p className="text-muted">ما دعيتوا أحد للحين.</p>}
        <ol className="divide-y divide-line">
          {invites.map((inv) => (
            <li key={inv.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-violet font-bold text-white">{inv.position}</span>
                <div>
                  <Link href={`/company/applicants/${inv.application_id}`} target="_blank" className="font-bold hover:text-violet">{cvs.get(inv.applicant_id)?.full_name ?? 'متقدم'}</Link>
                  <p className="text-sm text-muted">توافق {score(inv.applicant_id)}٪ · {STATUS[inv.status]}</p>
                </div>
              </div>
              {session.status === 'scheduled' && (
                <div className="flex gap-2">
                  {(['done', 'no_show', 'invited'] as const).filter((st) => st !== inv.status).map((st) => (
                    <form key={st} action={setInviteStatus}>
                      <input type="hidden" name="session_id" value={session.id} />
                      <input type="hidden" name="invite_id" value={inv.id} />
                      <input type="hidden" name="status" value={st} />
                      <button className="rounded-full bg-mist px-4 py-2 text-sm hover:bg-line">{st === 'done' ? '✓ تمت' : st === 'no_show' ? 'ما حضر' : 'رجّعه ينتظر'}</button>
                    </form>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ol>
      </section>

      {session.status === 'scheduled' && (
        <section className={card}>
          <h2 className="mb-1 text-xl font-bold">ادعُ متقدمين</h2>
          <p className="mb-4 text-sm text-muted">المرشحون الأساسيون محددين تلقائياً. يوصلهم إيميل بالموعد، وتذكير قبلها بنصف ساعة.</p>
          <InviteForm sessionId={session.id} candidates={candidates} />
        </section>
      )}
    </div>
  );
}

export default function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <CompanyShell>
      <Suspense fallback={<p className="text-muted">جاري التحميل...</p>}>
        <Session params={params} />
      </Suspense>
    </CompanyShell>
  );
}
