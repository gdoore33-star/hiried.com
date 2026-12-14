'use client';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase/client';
import { SiteHeader, BoldShapes } from './site-header';
import { ApplyModal } from './apply-modal';
import { useViewer } from '@/lib/use-viewer';
import Link from 'next/link';
import { SavedJobButton } from './saved-job-button';
import { EDUCATION_LEVELS, JOB_TYPE_OPTIONS, fmtSalary } from '@/lib/jobs';
import { SiteFooter } from './site-footer';

type Job = {
  id: string;
  title: string;
  description: string | null;
  city?: string | null;
  job_type?: string | null;
  education?: string | null;
  salary_min?: number | null;
  salary_max?: number | null;
  challenge?: string | null;
  companies: { id: string; name: string; logo_url?: string | null; verified_at?: string | null } | null;
};

// Card looks cycle through the three accent styles of the design.
const CARD_STYLES = [
  { card: 'bg-violet text-white', meta: 'text-[#EDE9FE]', btn: 'bg-white text-ink hover:bg-[#EDE9FE]' },
  { card: 'bg-sky text-ink', meta: 'text-sky-ink', btn: 'bg-ink text-sky hover:bg-[#2A2550]' },
  { card: 'bg-paper border border-line text-ink', meta: 'text-muted', btn: 'bg-ink text-sky hover:bg-[#2A2550]' },
];

export default function Home() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [jobType, setJobType] = useState('');
  const [education, setEducation] = useState('');
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const { role } = useViewer();
  const canApply = !role || role === 'applicant';

  useEffect(() => {
    supabase
      .from('jobs')
      .select('id, title, description, city, job_type, education, salary_min, salary_max, challenge, companies(id, name, logo_url, verified_at)')
      .eq('is_open', true)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setJobs((data as unknown as Job[]) ?? []);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (role !== 'applicant') return;
    supabase.from('saved_jobs').select('job_id').then(({ data }) => setSavedIds(new Set((data ?? []).map((r) => r.job_id))));
  }, [role]);

  const cities = [...new Set(jobs.map((j) => j.city).filter(Boolean) as string[])].sort();

  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  const q = query.trim().toLowerCase();
  const filtering = !!(q || city || jobType || education);
  const visibleJobs = jobs.filter((j) =>
    (!q || `${j.title} ${j.description ?? ''} ${j.companies?.name ?? ''}`.toLowerCase().includes(q)) &&
    (!city || j.city === city) &&
    (!jobType || j.job_type === jobType) &&
    (!education || j.education === education));
  const clearAll = () => { setQuery(''); setCity(''); setJobType(''); setEducation(''); };
  const filterClass = 'min-h-[44px] rounded-full border border-line bg-paper px-4 text-sm text-ink focus:border-violet focus:outline-none';

  return (
    <main className="relative min-h-screen overflow-hidden bg-paper text-ink">
      <BoldShapes />
      <SiteHeader />

      <section className="relative z-10 max-w-3xl px-6 pb-14 pt-12 sm:px-16 sm:pt-16">
        <p className="mb-5 inline-block rounded-full border border-line bg-paper px-4 py-2 text-sm text-violet">
          منصة توظيف بمقابلات فيديو مباشرة
        </p>
        <h1 className="text-5xl font-bold leading-tight sm:text-7xl sm:leading-[1.1]">
          وظيفتك الجاية
          <br />
          <span className="text-violet">تبدأ من هنا</span>
        </h1>
        <p className="mb-9 mt-6 text-lg leading-relaxed text-muted sm:text-xl">
          {role === 'company'
            ? 'انشروا وظائفكم واستقبلوا المتقدمين وسيرهم الذاتية من لوحة الشركة.'
            : role === 'admin'
              ? 'هذي الواجهة العامة للموقع كما يشوفها الزوار.'
              : 'قدّم بضغطة، وتابع طلبك خطوة بخطوة، وسوّ سيرتك الذاتية باحتراف.'}
        </p>
        <form
          role="search"
          onSubmit={(e) => { e.preventDefault(); document.getElementById('jobs')?.scrollIntoView({ behavior: 'smooth' }); }}
          className="flex gap-3 rounded-2xl border-2 border-violet bg-paper p-2.5"
        >
          <label htmlFor="job-search" className="sr-only">ابحث عن وظيفة</label>
          <input
            id="job-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="المسمى الوظيفي أو المهارة"
            className="min-w-0 flex-1 bg-transparent px-4 py-3 text-lg text-ink placeholder:text-muted focus:outline-none"
          />
          <button type="submit" className="min-h-[52px] rounded-xl bg-violet px-8 text-lg font-bold text-white hover:bg-violet-dark">
            ابحث
          </button>
        </form>
      </section>

      <section id="jobs" className="relative z-10 px-6 pb-20 pt-6 sm:px-16">
        <div className="mb-6 flex items-baseline justify-between">
          <h2 className="text-3xl font-bold">وظائف متاحة الحين</h2>
          {filtering && <button onClick={clearAll} className="text-violet hover:underline">مسح البحث</button>}
        </div>
        <div className="mb-6 flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="f-city">المدينة</label>
          <select id="f-city" value={city} onChange={(e) => setCity(e.target.value)} className={filterClass}>
            <option value="">كل المدن</option>
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <label className="sr-only" htmlFor="f-type">نوع الدوام</label>
          <select id="f-type" value={jobType} onChange={(e) => setJobType(e.target.value)} className={filterClass}>
            <option value="">كل أنواع الدوام</option>
            {JOB_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <label className="sr-only" htmlFor="f-edu">المؤهل</label>
          <select id="f-edu" value={education} onChange={(e) => setEducation(e.target.value)} className={filterClass}>
            <option value="">أي مؤهل</option>
            {EDUCATION_LEVELS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        {loading && <p className="text-muted">جاري التحميل...</p>}
        {!loading && visibleJobs.length === 0 && (
          <p className="text-muted">{filtering ? 'ما لقينا وظيفة بهالبحث.' : 'لا توجد وظائف متاحة حالياً.'}</p>
        )}

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visibleJobs.map((job, i) => {
            const s = CARD_STYLES[i % CARD_STYLES.length];
            return (
              <article key={job.id} className={`flex flex-col gap-3.5 rounded-[28px] p-7 ${s.card}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {job.companies?.logo_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={job.companies.logo_url} alt="" className="h-12 w-12 rounded-2xl bg-white object-contain p-1" />
                    )}
                    <h3 className="text-2xl font-bold leading-snug">
                      <Link href={`/jobs/${job.id}`} className="hover:underline">{job.title}</Link>
                    </h3>
                  </div>
                  {canApply && <SavedJobButton key={`${job.id}-${savedIds.has(job.id)}`} jobId={job.id} initialSaved={savedIds.has(job.id)} className="shrink-0" />}
                </div>
                {(job.companies?.name || job.city || job.job_type || job.education) && (
                  <p className={`text-[15px] ${s.meta}`}>
                    {job.companies?.name && <>{job.companies.name}{job.companies.verified_at && <span title="شركة موثّقة" aria-label="شركة موثّقة"> ✓</span>}</>}
                    {[job.city, job.job_type, job.education && `المؤهل: ${job.education}`]
                      .filter(Boolean)
                      .map((x, i) => `${i === 0 && !job.companies?.name ? '' : ' · '}${x}`)
                      .join('')}
                  </p>
                )}
                {fmtSalary(job.salary_min, job.salary_max) && <p className="text-[15px] font-bold">{fmtSalary(job.salary_min, job.salary_max)}</p>}
                {job.description && <p className={`line-clamp-3 text-[15px] leading-relaxed ${s.meta}`}>{job.description}</p>}
                <div className="mt-auto flex flex-wrap items-center gap-3 pt-2">
                  {canApply && (
                    <button
                      onClick={() => setSelectedJob(job)}
                      className={`rounded-full px-6 py-3 text-[15px] font-bold transition-colors ${s.btn}`}
                    >
                      قدّم الآن
                    </button>
                  )}
                  <Link href={`/jobs/${job.id}`} className="text-[15px] underline-offset-4 hover:underline">التفاصيل</Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {selectedJob && (
        <ApplyModal
          key={selectedJob.id}
          jobId={selectedJob.id}
          title={selectedJob.title}
          company={selectedJob.companies?.name}
          challenge={selectedJob.challenge}
          onClose={() => setSelectedJob(null)}
        />
      )}
      <SiteFooter />
    </main>
  );
}
