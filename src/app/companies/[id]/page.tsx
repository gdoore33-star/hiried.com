import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getT } from '@/lib/i18n/server';
import { tv, fmtSalaryT, jobTitle } from '@/lib/i18n';
import { SiteHeader, BoldShapes } from '@/app/site-header';
import { SiteFooter } from '@/app/site-footer';

// Public company page: profile, verification badge and open jobs.
async function CompanyView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { t, locale } = await getT();
  const supabase = await createClient();
  const [{ data: company }, { data: jobs }] = await Promise.all([
    supabase.from('companies').select('id, name, description, logo_url, website, city, verified_at').eq('id', id).maybeSingle(),
    supabase.from('jobs').select('id, title, title_en, city, job_type, salary_min, salary_max').eq('company_id', id).eq('is_open', true).order('created_at', { ascending: false }),
  ]);
  if (!company) notFound();

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center gap-5 rounded-[28px] border border-line bg-paper p-7">
        {company.logo_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={company.logo_url} alt="" className="h-20 w-20 rounded-3xl bg-white object-contain p-1.5 shadow" />
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-bold">{company.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-muted">
            {company.verified_at
              ? <span className="rounded-full bg-violet px-3 py-1 text-sm font-bold text-white">{t('cp.verified')}</span>
              : <span className="rounded-full bg-mist px-3 py-1 text-sm">{t('cp.notVerified')}</span>}
            {company.city && <span>{company.city}</span>}
            {company.website && <a href={company.website} target="_blank" rel="noopener noreferrer nofollow" dir="ltr" className="text-violet hover:underline">{company.website.replace(/^https?:\/\//, '')}</a>}
          </p>
        </div>
      </section>
      {company.description && <p className="whitespace-pre-line rounded-[28px] border border-line bg-paper p-7 leading-loose">{company.description}</p>}
      <section className="rounded-[28px] border border-line bg-paper p-7">
        <h2 className="mb-4 text-xl font-bold">{t('cp.openJobs', { n: jobs?.length ?? 0 })}</h2>
        {(jobs ?? []).length === 0 && <p className="text-muted">{t('cp.none')}</p>}
        <ul className="divide-y divide-line">
          {(jobs ?? []).map((j) => (
            <li key={j.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                <Link href={`/jobs/${j.id}`} className="text-lg font-bold hover:text-violet">{jobTitle(j, locale)}</Link>
                <p className="text-sm text-muted">{[j.city, tv(t, j.job_type), fmtSalaryT(j.salary_min, j.salary_max, t, locale)].filter(Boolean).join(' · ')}</p>
              </div>
              <Link href={`/jobs/${j.id}`} className="rounded-full bg-violet px-5 py-2.5 text-sm font-bold text-white hover:bg-violet-dark">{t('job.details')}</Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default function CompanyPublicPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="relative min-h-screen overflow-hidden bg-paper text-ink">
      <BoldShapes />
      <SiteHeader />
      <div className="relative z-10 mx-auto max-w-3xl px-6 pb-16 pt-4">
        <Suspense fallback={null}>
          <CompanyView params={params} />
        </Suspense>
      </div>
      <SiteFooter />
    </main>
  );
}
