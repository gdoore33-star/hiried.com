import { Fragment, Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getMyCompany } from '@/lib/company';
import { JOB_TYPE_OPTIONS, fmtSalary } from '@/lib/jobs';
import { computeMatch, matchClass, tierOf } from '@/lib/match';
import { NewSessionForm } from '@/app/company/sessions/session-forms';
import { cleanCv } from '@/lib/cv';
import { toggleJob } from '../../actions';
import { EditJobForm, StageSelect } from '../../job-forms';
import { CompanyShell, card } from '../../ui';
import { InterviewControl } from '@/app/interview/schedule-form';
import { fmtDateTimeAr } from '@/lib/email';
import { nowMs } from '@/lib/codes';

type AppRow = { id: string; applicant_id: string; stage: string; created_at: string; stage_updated_at: string };

async function JobDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ sort?: string }> }) {
  const { id } = await params;
  const { sort } = await searchParams;
  const { supabase, company, active } = await getMyCompany();
  if (!company || !active) notFound();

  const { data: job } = await supabase
    .from('jobs')
    .select('id, title, title_en, description, city, job_type, education, is_open, salary_min, salary_max, benefits, skills, experience_years, interview_questions, challenge')
    .eq('id', id)
    .eq('company_id', company.id)
    .maybeSingle();
  if (!job) notFound();

  const { data: appsData } = await supabase
    .from('applications').select('id, applicant_id, stage, created_at, stage_updated_at').eq('job_id', id).order('created_at', { ascending: false });
  let apps = (appsData ?? []) as AppRow[];
  const ids = apps.map((a) => a.applicant_id);
  const [{ data: cvsData }, { data: profilesData }] = ids.length
    ? await Promise.all([
        supabase.from('cvs').select('*').in('user_id', ids),
        supabase.from('profiles').select('id, avatar_url').in('id', ids),
      ])
    : [{ data: [] }, { data: [] }];
  const cvs = new Map(((cvsData ?? []) as Record<string, unknown>[]).map((c) => [c.user_id as string, { ...cleanCv(c), years_experience: c.years_experience as number | null }]));
  const matches = new Map(apps.map((a) => [a.id, computeMatch(job, cvs.get(a.applicant_id) ?? null)]));
  // Main candidates (60%+) first, then backups (30–59%), then older low matches.
  const rank = { primary: 0, backup: 1, low: 2 } as const;
  const tierFor = (id: string) => tierOf(matches.get(id)?.score ?? 0);
  apps = [...apps].sort((x, y) =>
    rank[tierFor(x.id)] - rank[tierFor(y.id)] ||
    (sort === 'match' ? (matches.get(y.id)?.score ?? 0) - (matches.get(x.id)?.score ?? 0) : 0));
  const TIER_TITLE = {
    primary: 'المرشحون الأساسيون (توافق ٦٠٪ فأكثر)',
    backup: 'مرشحون احتياط (توافق ٣٠–٥٩٪): ارجعوا لهم إذا ما تم التوظيف من الأساسيين',
    low: 'توافق أقل من ٣٠٪ (قدّموا قبل تفعيل الحد الأدنى)',
  };

  const { data: sessionsData } = await supabase
    .from('interview_sessions').select('id, starts_at, ends_at, status').eq('job_id', id).eq('status', 'scheduled').order('starts_at');
  const sessions = (sessionsData ?? []).filter((x: { ends_at: string }) => new Date(x.ends_at).getTime() + 3600000 > nowMs());
  const appIds = apps.map((a) => a.id);
  const { data: ivData } = appIds.length
    ? await supabase.from('interviews').select('id, application_id, scheduled_at, duration_minutes')
        .in('application_id', appIds).eq('status', 'scheduled')
    : { data: [] };
  const now = nowMs();
  const upcoming = new Map(
    (ivData ?? [])
      .filter((iv: { scheduled_at: string; duration_minutes: number }) => new Date(iv.scheduled_at).getTime() + (iv.duration_minutes + 60) * 60000 > now)
      .map((iv: { id: string; application_id: string; scheduled_at: string }) => [iv.application_id, { id: iv.id, whenText: fmtDateTimeAr(new Date(iv.scheduled_at)) }]),
  );
  // datetime-local "min" in Riyadh time, 15 minutes from now
  const minValue = new Date(now + 3 * 3600000 + 15 * 60000).toISOString().slice(0, 16);
  const avatars = new Map((profilesData ?? []).map((p: { id: string; avatar_url: string | null }) => [p.id, p.avatar_url]));

  return (
    <div className="space-y-6">
      <Link href="/company" className="text-muted hover:text-ink">← لوحة الشركة</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">{job.title}</h1>
          <p className="mt-1 text-muted">{[job.city, job.job_type, job.education, fmtSalary(job.salary_min, job.salary_max)].filter(Boolean).join(' · ')}</p>
        </div>
        <form action={toggleJob}>
          <input type="hidden" name="job_id" value={job.id} />
          <input type="hidden" name="open" value={job.is_open ? '0' : '1'} />
          <button type="submit" className="rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-medium hover:border-violet">
            {job.is_open ? 'أغلق الوظيفة' : 'أعد نشرها'}
          </button>
        </form>
      </div>

      <section className={card}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">المتقدمين ({apps.length.toLocaleString('ar-SA')})</h2>
          {apps.length > 0 && (
            <div className="flex flex-wrap gap-2 text-sm">
              <Link href={`/company/jobs/${job.id}`} className={`rounded-full px-4 py-2 ${sort !== 'match' ? 'bg-ink text-sky' : 'bg-mist'}`}>الأحدث</Link>
              <Link href={`/company/jobs/${job.id}?sort=match`} className={`rounded-full px-4 py-2 ${sort === 'match' ? 'bg-ink text-sky' : 'bg-mist'}`}>الأعلى توافقاً</Link>
              <Link href={`/company/jobs/${job.id}/compare`} className="rounded-full bg-violet px-4 py-2 font-bold text-white">قارن المرشحين</Link>
            </div>
          )}
        </div>
        {apps.length > 0 && <p className="mb-2 text-xs text-muted">نسبة التوافق للاسترشاد فقط (المهارات، المؤهل، الخبرة، المدينة، المجال)، والقرار لكم.</p>}
        {apps.length === 0 && <p className="text-muted">ما فيه متقدمين للحين.</p>}
        <ul className="divide-y divide-line">
          {apps.map((a, idx) => {
            const cv = cvs.get(a.applicant_id);
            const tier = tierFor(a.id);
            const heading = idx === 0 || tierFor(apps[idx - 1].id) !== tier
              ? <p className={`pb-2 pt-5 text-sm font-bold ${tier === 'primary' ? 'text-[#166534]' : tier === 'backup' ? 'text-[#92400E]' : 'text-muted'}`}>{TIER_TITLE[tier]}</p>
              : null;
            const avatar = avatars.get(a.applicant_id);
            return (
              <Fragment key={a.id}>
              {heading}
              <li className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-mist">
                    {avatar && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={avatar} alt="" className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold">{cv?.full_name ?? 'متقدم'}</p>
                    <p className="text-sm text-muted">
                      {[cv?.headline, cv?.city, cv?.years_experience ? `${cv.years_experience} سنوات خبرة` : null].filter(Boolean).join(' · ')}
                      {' · '}
                      {new Date(a.created_at).toLocaleDateString('ar-SA', { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <InterviewControl applicationId={a.id} upcoming={upcoming.get(a.id) ?? null} minValue={minValue} />
                  <span title={(matches.get(a.id)?.good ?? []).join(' · ')} className={`rounded-full px-3 py-2 text-sm font-bold ${matchClass(matches.get(a.id)?.score ?? 0)}`}>
                    توافق {(matches.get(a.id)?.score ?? 0).toLocaleString('ar-SA')}٪
                  </span>
                  <StageSelect applicationId={a.id} current={a.stage} />
                  <Link href={`/company/applicants/${a.id}`} className="rounded-full bg-violet px-5 py-2.5 text-sm font-bold text-white hover:bg-violet-dark">الملف والتقييم</Link>
                </div>
              </li>
              </Fragment>
            );
          })}
        </ul>
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold">يوم المقابلات وصالة الانتظار</h2>
        <p className="mb-4 mt-1 text-sm text-muted">
          حددوا يوم وساعات للمقابلات، وادعوا المتقدمين. كل واحد يدخل ينتظر في صالة الانتظار، وأنتم تدخّلونه بدوره.
        </p>
        {sessions.length > 0 && (
          <ul className="mb-5 space-y-2">
            {sessions.map((x: { id: string; starts_at: string; ends_at: string }) => (
              <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-mist p-4">
                <span className="font-bold">{fmtDateTimeAr(new Date(x.starts_at))} ← {new Date(x.ends_at).toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Riyadh' })}</span>
                <Link href={`/company/sessions/${x.id}`} className="rounded-full bg-violet px-5 py-2.5 text-sm font-bold text-white hover:bg-violet-dark">افتح الجلسة</Link>
              </li>
            ))}
          </ul>
        )}
        <NewSessionForm jobId={job.id} minDate={new Date(nowMs() + 3 * 3600000).toISOString().slice(0, 10)} />
      </section>

      <section className={card}>
        <h2 className="mb-4 text-xl font-bold">تعديل الوظيفة</h2>
        <EditJobForm job={job} types={JOB_TYPE_OPTIONS} />
      </section>
    </div>
  );
}

export default function JobPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ sort?: string }> }) {
  return (
    <CompanyShell>
      <Suspense fallback={<p className="text-muted">جاري التحميل...</p>}>
        <JobDetail params={params} searchParams={searchParams} />
      </Suspense>
    </CompanyShell>
  );
}
