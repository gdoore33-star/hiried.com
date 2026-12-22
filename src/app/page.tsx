'use client';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase/client';
import { SiteHeader, PalmShape } from './site-header';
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

  const filterClass = 'min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 text-sm text-ink focus:border-violet focus:outline-none';

  return (
    <main className="relative min-h-screen bg-mist/40 text-ink">
      <SiteHeader />

      <section className="relative overflow-hidden bg-violet px-6 pb-16 pt-10 text-white sm:px-16">
        <PalmShape fill="#F6EFE3" className="pointer-events-none absolute -top-8 left-6 h-[440px] w-[400px] opacity-[0.14] blur-[1.5px] sm:left-16" />
        <div className="relative max-w-3xl">
          <h1 className="text-4xl font-bold leading-snug sm:text-5xl">وظيفتك القادمة تبدأ من هنا</h1>
          <p className="mb-8 mt-4 text-lg leading-relaxed text-[#CFE3DA]">
            {role === 'company'
              ? 'انشروا وظائفكم واستقبلوا المتقدمين وسيرهم الذاتية من لوحة الشركة.'
              : role === 'admin'
                ? 'هذه هي الواجهة العامة للموقع كما يراها الزوار.'
                : 'قدّم بنقرة واحدة، وتابع طلبك خطوة بخطوة، وأجرِ مقابلتك بالفيديو مباشرة من متصفحك.'}
          </p>
        </div>
        <form
          role="search"
          onSubmit={(e) => { e.preventDefault(); document.getElementById('jobs')?.scrollIntoView({ behavior: 'smooth' }); }}
          className="relative grid max-w-4xl gap-2 rounded-2xl bg-paper p-2.5 sm:grid-cols-[2fr_1fr_auto]"
        >
          <label htmlFor="job-search" className="sr-only">ابحث عن وظيفة</label>
          <input
            id="job-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="المسمى الوظيفي أو المهارة"
            className="min-w-0 bg-transparent px-4 py-3 text-lg text-ink placeholder:text-muted focus:outline-none"
          />
          <label htmlFor="hero-city" className="sr-only">المدينة</label>
          <select id="hero-city" value={city} onChange={(e) => setCity(e.target.value)}
            className="min-h-[48px] border-line bg-transparent px-3 text-ink focus:outline-none sm:border-r">
            <option value="">كل المدن</option>
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <button type="submit" className="min-h-[52px] rounded-xl bg-sky px-8 text-lg font-bold text-sky-ink hover:brightness-95">
            ابحث
          </button>
        </form>
      </section>

      <section id="jobs" className="relative grid gap-6 px-6 pb-20 pt-8 sm:px-16 lg:grid-cols-[260px_1fr]">
        <aside className="h-fit space-y-4 rounded-2xl border border-line bg-paper p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">تصفية النتائج</h2>
            {filtering && <button onClick={clearAll} className="text-sm text-violet hover:underline">مسح</button>}
          </div>
          <label className="block space-y-1.5"><span className="text-sm text-muted">نوع الدوام</span>
            <select value={jobType} onChange={(e) => setJobType(e.target.value)} className={filterClass}>
              <option value="">كل أنواع الدوام</option>
              {JOB_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select></label>
          <label className="block space-y-1.5"><span className="text-sm text-muted">المؤهل</span>
            <select value={education} onChange={(e) => setEducation(e.target.value)} className={filterClass}>
              <option value="">أي مؤهل</option>
              {EDUCATION_LEVELS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select></label>
        </aside>

        <div className="space-y-3">
          <h2 className="text-2xl font-bold">الوظائف المتاحة الآن</h2>
          {loading && <p className="text-muted">جارٍ التحميل...</p>}
          {!loading && (
            <p className="text-sm text-muted">
              {visibleJobs.length === 0
                ? (filtering ? 'لا توجد وظائف تطابق بحثك.' : 'لا توجد وظائف متاحة حالياً.')
                : `${visibleJobs.length.toLocaleString('ar-SA')} وظيفة متاحة`}
            </p>
          )}
          {visibleJobs.map((job) => (
            <article key={job.id} className="flex flex-col gap-4 rounded-2xl border border-line bg-paper p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-mist">
                  {job.companies?.logo_url
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={job.companies.logo_url} alt="" className="h-full w-full bg-white object-contain p-1" />
                    : <span aria-hidden="true" className="text-xl font-bold text-violet">{(job.companies?.name ?? 'H').slice(0, 1)}</span>}
                </div>
                <div className="min-w-0">
                  <h3 className="text-lg font-bold">
                    <Link href={`/jobs/${job.id}`} className="hover:text-violet">{job.title}</Link>
                    {job.companies?.verified_at && <span className="mr-2 rounded-md bg-lilac px-2 py-0.5 align-middle text-xs font-medium text-violet">✓ شركة موثّقة</span>}
                  </h3>
                  <p className="mt-1 text-sm text-muted">
                    {[job.companies?.name, job.city, job.job_type, job.education && `المؤهل: ${job.education}`, fmtSalary(job.salary_min, job.salary_max)].filter(Boolean).join(' · ')}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {canApply && <SavedJobButton key={`${job.id}-${savedIds.has(job.id)}`} jobId={job.id} initialSaved={savedIds.has(job.id)} />}
                <Link href={`/jobs/${job.id}`} className="rounded-xl border border-line px-4 py-2.5 text-sm hover:border-violet">التفاصيل</Link>
                {canApply && (
                  <button onClick={() => setSelectedJob(job)} className="rounded-xl bg-violet px-5 py-2.5 text-sm font-bold text-white hover:bg-violet-dark">
                    قدّم الآن
                  </button>
                )}
              </div>
            </article>
          ))}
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
