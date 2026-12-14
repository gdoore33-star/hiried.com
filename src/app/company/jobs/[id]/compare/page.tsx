import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getMyCompany } from '@/lib/company';
import { cleanCv } from '@/lib/cv';
import { computeMatch, educationLevel, matchClass } from '@/lib/match';
import { EDUCATION_LEVELS } from '@/lib/jobs';
import { COMPANY_STAGE_LABELS } from '@/lib/track';
import { CompanyShell, card } from '../../../ui';

const REC: Record<string, string> = { hire: 'أنصح بتوظيفه', maybe: 'محتمل', no: 'لا أنصح' };

// Side-by-side comparison of a job's applicants (Hiried Match + evaluations).
async function Compare({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, company, active } = await getMyCompany();
  if (!company || !active) notFound();

  const { data: job } = await supabase
    .from('jobs').select('id, title, city, job_type, education, skills, experience_years')
    .eq('id', id).eq('company_id', company.id).maybeSingle();
  if (!job) notFound();

  const { data: appsData } = await supabase.from('applications').select('id, applicant_id, stage').eq('job_id', id);
  const apps = appsData ?? [];
  const ids = apps.map((a) => a.applicant_id);
  const [{ data: cvsData }, { data: evalsData }] = ids.length
    ? await Promise.all([
        supabase.from('cvs').select('*').in('user_id', ids),
        supabase.from('evaluations').select('application_id, scores, recommendation').in('application_id', apps.map((a) => a.id)),
      ])
    : [{ data: [] }, { data: [] }];
  const cvs = new Map(((cvsData ?? []) as Record<string, unknown>[]).map((c) => [c.user_id as string, { ...cleanCv(c), years_experience: c.years_experience as number | null }]));
  const evals = new Map((evalsData ?? []).map((e: { application_id: string; scores: Record<string, number>; recommendation: string | null }) => [e.application_id, e]));

  const rows = apps
    .map((a) => {
      const cv = cvs.get(a.applicant_id) ?? null;
      const m = computeMatch(job, cv);
      const ev = evals.get(a.id);
      const vals = ev ? Object.values(ev.scores ?? {}) : [];
      const avg = vals.length ? vals.reduce((x, y) => x + y, 0) / vals.length : null;
      const lvl = educationLevel(cv?.education);
      const skillHits = (job.skills ?? []).length ? m.good.find((g) => g.startsWith('عنده')) ?? '—' : '—';
      return { a, cv, m, ev, avg, edu: lvl ? EDUCATION_LEVELS[lvl - 1] : '—', skillHits };
    })
    .sort((x, y) => (y.avg ?? 0) - (x.avg ?? 0) || y.m.score - x.m.score);

  const th = 'px-3 py-3 text-right text-sm font-medium text-muted';
  const td = 'px-3 py-3 align-top text-sm';

  return (
    <div className="space-y-6">
      <Link href={`/company/jobs/${job.id}`} className="text-muted hover:text-ink">← {job.title}</Link>
      <h1 className="text-3xl font-bold">مقارنة المرشحين</h1>
      <section className={`${card} overflow-x-auto`}>
        {rows.length === 0 ? <p className="text-muted">ما فيه متقدمين للحين.</p> : (
          <table className="w-full min-w-[760px] border-collapse">
            <thead><tr className="border-b border-line">
              <th className={th}>المرشح</th><th className={th}>التوافق</th><th className={th}>تقييم المقابلة</th>
              <th className={th}>التوصية</th><th className={th}>المؤهل</th><th className={th}>الخبرة</th>
              <th className={th}>المهارات</th><th className={th}>المرحلة</th>
            </tr></thead>
            <tbody>
              {rows.map(({ a, cv, m, ev, avg, edu, skillHits }) => (
                <tr key={a.id} className="border-b border-line last:border-0">
                  <td className={td}><Link href={`/company/applicants/${a.id}`} className="font-bold text-violet hover:underline">{cv?.full_name ?? 'متقدم'}</Link></td>
                  <td className={td}><span className={`rounded-full px-3 py-1 font-bold ${matchClass(m.score)}`}>{m.score.toLocaleString('ar-SA')}٪</span></td>
                  <td className={td}>{avg !== null ? `${avg.toFixed(1)} / ٥` : '—'}</td>
                  <td className={td}>{ev?.recommendation ? REC[ev.recommendation] : '—'}</td>
                  <td className={td}>{edu}</td>
                  <td className={td}>{cv?.years_experience != null ? `${cv.years_experience} سنوات` : '—'}</td>
                  <td className={td}>{skillHits}</td>
                  <td className={td}>{COMPANY_STAGE_LABELS[a.stage] ?? a.stage}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <p className="text-xs text-muted">الترتيب حسب تقييم المقابلة ثم التوافق. للاسترشاد فقط، والقرار النهائي لكم.</p>
    </div>
  );
}

export default function ComparePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <CompanyShell>
      <Suspense fallback={<p className="text-muted">جاري التحميل...</p>}>
        <Compare params={params} />
      </Suspense>
    </CompanyShell>
  );
}
