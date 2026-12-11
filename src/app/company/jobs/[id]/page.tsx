import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getMyCompany, JOB_TYPES, STATUS_LABELS } from '@/lib/company';
import { toggleJob } from '../../actions';
import { EditJobForm, StatusSelect } from '../../job-forms';
import { CompanyShell, card } from '../../ui';
import { InterviewControl } from '@/app/interview/schedule-form';
import { fmtDateTimeAr } from '@/lib/email';
import { nowMs } from '@/lib/codes';

type AppRow = { id: string; applicant_id: string; status: string; created_at: string };
type CvRow = { user_id: string; full_name: string; headline: string | null; city: string | null };

async function JobDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, company, active } = await getMyCompany();
  if (!company || !active) notFound();

  const { data: job } = await supabase
    .from('jobs')
    .select('id, title, description, city, job_type, education, is_open')
    .eq('id', id)
    .eq('company_id', company.id)
    .maybeSingle();
  if (!job) notFound();

  const [{ data: appsData }, { data: statuses }] = await Promise.all([
    supabase.from('applications').select('id, applicant_id, status, created_at').eq('job_id', id).order('created_at', { ascending: false }),
    supabase.rpc('application_statuses'),
  ]);
  const apps = (appsData ?? []) as AppRow[];
  const ids = apps.map((a) => a.applicant_id);
  const [{ data: cvsData }, { data: profilesData }] = ids.length
    ? await Promise.all([
        supabase.from('cvs').select('user_id, full_name, headline, city').in('user_id', ids),
        supabase.from('profiles').select('id, avatar_url').in('id', ids),
      ])
    : [{ data: [] }, { data: [] }];
  const cvs = new Map((cvsData as CvRow[] | null ?? []).map((c) => [c.user_id, c]));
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
  const options = (Array.isArray(statuses) ? (statuses as string[]) : []).map((s) => ({ value: s, label: STATUS_LABELS[s] ?? s }));

  return (
    <div className="space-y-6">
      <Link href="/company" className="text-muted hover:text-ink">← لوحة الشركة</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">{job.title}</h1>
        <form action={toggleJob}>
          <input type="hidden" name="job_id" value={job.id} />
          <input type="hidden" name="open" value={job.is_open ? '0' : '1'} />
          <button type="submit" className="rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-medium hover:border-violet">
            {job.is_open ? 'أغلق الوظيفة' : 'أعد نشرها'}
          </button>
        </form>
      </div>

      <section className={card}>
        <h2 className="mb-4 text-xl font-bold">المتقدمين ({apps.length.toLocaleString('ar-SA')})</h2>
        {apps.length === 0 && <p className="text-muted">ما فيه متقدمين للحين.</p>}
        <ul className="divide-y divide-line">
          {apps.map((a) => {
            const cv = cvs.get(a.applicant_id);
            const avatar = avatars.get(a.applicant_id);
            return (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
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
                      {[cv?.headline, cv?.city].filter(Boolean).join(' · ')}
                      {' · '}
                      {new Date(a.created_at).toLocaleDateString('ar-SA', { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <InterviewControl applicationId={a.id} upcoming={upcoming.get(a.id) ?? null} minValue={minValue} />
                  {options.length > 0 && <StatusSelect applicationId={a.id} current={a.status} options={options} />}
                  <Link href={`/company/applicants/${a.id}`} className="rounded-full bg-violet px-5 py-2.5 text-sm font-bold text-white hover:bg-violet-dark">السيرة الذاتية</Link>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className={card}>
        <h2 className="mb-4 text-xl font-bold">تعديل الوظيفة</h2>
        <EditJobForm job={job} types={JOB_TYPES} />
      </section>
    </div>
  );
}

export default function JobPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <CompanyShell>
      <Suspense fallback={<p className="text-muted">جاري التحميل...</p>}>
        <JobDetail params={params} />
      </Suspense>
    </CompanyShell>
  );
}
