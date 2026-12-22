import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/auth';
import { getT } from '@/lib/i18n/server';
import { tv, fmtSalaryT, jobTitle } from '@/lib/i18n';
import { SiteHeader, BoldShapes } from '@/app/site-header';
import { SiteFooter } from '@/app/site-footer';
import { SavedJobButton } from '@/app/saved-job-button';
import { ApplyButton, ReportJob } from '../job-client';

type Job = {
  id: string; title: string; title_en: string | null; description: string | null; city: string | null; job_type: string | null; education: string | null;
  salary_min: number | null; salary_max: number | null; benefits: string | null; skills: string[] | null;
  experience_years: number | null; challenge: string | null; is_open: boolean; created_at: string;
  companies: { id: string; name: string; logo_url: string | null; verified_at: string | null; city: string | null } | null;
};

async function JobView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { t, locale } = await getT();
  const supabase = await createClient();
  const [{ data }, user] = await Promise.all([
    supabase.from('jobs')
      .select('id, title, title_en, description, city, job_type, education, salary_min, salary_max, benefits, skills, experience_years, challenge, is_open, created_at, companies(id, name, logo_url, verified_at, city)')
      .eq('id', id).maybeSingle(),
    getCurrentUser(),
  ]);
  const job = data as unknown as Job | null;
  if (!job) notFound();
  const canApply = job.is_open && (!user || user.role === 'applicant');
  let saved = false;
  if (user?.role === 'applicant') {
    const { data: s } = await supabase.from('saved_jobs').select('job_id').eq('job_id', job.id).maybeSingle();
    saved = !!s;
  }
  const salary = fmtSalaryT(job.salary_min, job.salary_max, t, locale);
  const facts = [
    job.city && [t('jp.city'), job.city],
    job.job_type && [t('jp.type'), tv(t, job.job_type)],
    job.education && [t('jp.edu'), tv(t, job.education)],
    job.experience_years != null && [t('jp.exp'), job.experience_years ? t('jp.years', { n: job.experience_years }) : t('jp.fresh')],
    salary && [t('jp.salary'), salary],
  ].filter(Boolean) as [string, string][];

  return (
    <article className="space-y-6">
      <div className="space-y-4 rounded-[28px] bg-violet p-8 text-white">
        {job.companies && (
          <Link href={`/companies/${job.companies.id}`} className="flex items-center gap-3 text-[#EDE9FE] hover:text-white">
            {job.companies.logo_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={job.companies.logo_url} alt="" className="h-12 w-12 rounded-2xl bg-white object-contain p-1" />
            )}
            <span className="text-lg">{job.companies.name}{job.companies.verified_at && <span className="mr-1 rounded-full bg-white px-2 py-0.5 text-xs font-bold text-violet">{t('jp.verifiedBadge')}</span>}</span>
          </Link>
        )}
        <h1 className="text-4xl font-bold leading-tight">{jobTitle(job, locale)}</h1>
        {!job.is_open && <p className="inline-block rounded-full bg-white/20 px-4 py-1.5">{t('jp.closed')}</p>}
        <div className="flex flex-wrap items-center gap-3">
          {canApply && <ApplyButton jobId={job.id} title={jobTitle(job, locale)} company={job.companies?.name} challenge={job.challenge} />}
          {(!user || user.role === 'applicant') && <SavedJobButton jobId={job.id} initialSaved={saved} />}
        </div>
      </div>

      {facts.length > 0 && (
        <dl className="grid gap-3 sm:grid-cols-3">
          {facts.map(([k, v]) => (
            <div key={k} className="rounded-2xl border border-line bg-paper p-4">
              <dt className="text-sm text-muted">{k}</dt>
              <dd className="mt-1 font-bold">{v}</dd>
            </div>
          ))}
        </dl>
      )}

      <section className="space-y-5 rounded-[28px] border border-line bg-paper p-7">
        {job.description && <div><h2 className="mb-2 text-xl font-bold">{t('jp.about')}</h2><p className="whitespace-pre-line leading-loose">{job.description}</p></div>}
        {(job.skills?.length ?? 0) > 0 && (
          <div><h2 className="mb-2 text-xl font-bold">{t('jp.skills')}</h2>
            <ul className="flex flex-wrap gap-2">{job.skills!.map((s) => <li key={s} className="rounded-full bg-mist px-3 py-1">{s}</li>)}</ul></div>
        )}
        {job.benefits && <div><h2 className="mb-2 text-xl font-bold">{t('jp.benefits')}</h2><p className="whitespace-pre-line leading-loose">{job.benefits}</p></div>}
        {job.challenge && <p className="rounded-2xl bg-sky p-4 text-sky-ink">{t('jp.challenge')}</p>}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/#jobs" className="text-violet hover:underline">{t('jp.all')}</Link>
        <ReportJob jobId={job.id} signedIn={!!user} />
      </div>
    </article>
  );
}

export default function JobPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="relative min-h-screen overflow-hidden bg-paper text-ink">
      <BoldShapes />
      <SiteHeader />
      <div className="relative z-10 mx-auto max-w-3xl px-6 pb-16 pt-4">
        <Suspense fallback={null}>
          <JobView params={params} />
        </Suspense>
      </div>
      <SiteFooter />
    </main>
  );
}
