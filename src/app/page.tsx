'use client';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase/client';
import { SiteHeader, BoldShapes } from './site-header';

type Job = {
  id: string;
  title: string;
  description: string | null;
  companies: { name: string } | null;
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

  useEffect(() => {
    supabase
      .from('jobs')
      .select('id, title, description, companies(name)')
      .eq('is_open', true)
      .then(({ data }) => {
        setJobs((data as unknown as Job[]) ?? []);
        setLoading(false);
      });
  }, []);

  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [formData, setFormData] = useState({ email: '', phone: '', nationalId: '', nationality: '' });

  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const closeModal = () => {
    setSelectedJob(null);
    setSubmitted(false);
    setFormData({ email: '', phone: '', nationalId: '', nationality: '' });
  };

  const q = query.trim().toLowerCase();
  const visibleJobs = q
    ? jobs.filter((j) => `${j.title} ${j.description ?? ''} ${j.companies?.name ?? ''}`.toLowerCase().includes(q))
    : jobs;

  const inputClass =
    'w-full rounded-xl border border-line bg-mist px-4 py-3 text-ink placeholder:text-muted focus:border-violet focus:outline-none';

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
          قدّم بضغطة، وتابع طلبك خطوة بخطوة، وسوّ سيرتك الذاتية باحتراف.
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
          {q && <button onClick={() => setQuery('')} className="text-violet hover:underline">مسح البحث</button>}
        </div>

        {loading && <p className="text-muted">جاري التحميل...</p>}
        {!loading && visibleJobs.length === 0 && (
          <p className="text-muted">{q ? 'ما لقينا وظيفة بهالكلمة.' : 'لا توجد وظائف متاحة حالياً.'}</p>
        )}

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visibleJobs.map((job, i) => {
            const s = CARD_STYLES[i % CARD_STYLES.length];
            return (
              <article key={job.id} className={`flex flex-col gap-3.5 rounded-[28px] p-7 ${s.card}`}>
                <h3 className="text-2xl font-bold leading-snug">{job.title}</h3>
                {job.companies?.name && <p className={`text-[15px] ${s.meta}`}>{job.companies.name}</p>}
                {job.description && <p className={`line-clamp-3 text-[15px] leading-relaxed ${s.meta}`}>{job.description}</p>}
                <button
                  onClick={() => setSelectedJob(job)}
                  className={`mt-2 self-start rounded-full px-6 py-3 text-[15px] font-bold transition-colors ${s.btn}`}
                >
                  قدّم الآن
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" aria-labelledby="apply-title" className="w-full max-w-lg space-y-6 rounded-[28px] border border-line bg-paper p-8 text-ink">
            <div className={`flex items-center justify-between border-b border-line pb-4 ${submitted ? 'hidden' : ''}`}>
              <h3 id="apply-title" className="text-xl font-bold">التقديم على: <span className="text-violet">{selectedJob.title}</span></h3>
              <button onClick={closeModal} aria-label="إغلاق" className="text-2xl text-muted hover:text-ink">✕</button>
            </div>
            {submitted ? (
              <div className="space-y-5 py-4 text-center">
                <div aria-hidden="true" className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-sky">
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#14112B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                </div>
                <h4 className="text-2xl font-bold">شكراً على تقديمك!</h4>
                <p className="leading-relaxed text-muted">
                  وصلنا طلبك على وظيفة <span className="font-bold text-violet">{selectedJob.title}</span>.
                  <br />
                  قبل موعد المقابلة المرئية بنص ساعة بتوصلك رسالة تذكير.
                </p>
                <button type="button" onClick={closeModal} className="rounded-full bg-violet px-8 py-3 font-bold text-white hover:bg-violet-dark">تمام</button>
              </div>
            ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-sm text-muted">البريد الإلكتروني</span>
                <input type="email" required dir="ltr" placeholder="name@example.com" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className={inputClass} />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm text-muted">رقم الجوال</span>
                <input type="tel" required dir="ltr" placeholder="05xxxxxxxx" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className={inputClass} />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm text-muted">الهوية الوطنية / الإقامة</span>
                <input type="text" required placeholder="أدخل رقم الهوية" value={formData.nationalId} onChange={(e) => setFormData({ ...formData, nationalId: e.target.value })} className={inputClass} />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm text-muted">الجنسية</span>
                <input type="text" required placeholder="أدخل جنسيتك" value={formData.nationality} onChange={(e) => setFormData({ ...formData, nationality: e.target.value })} className={inputClass} />
              </label>
              <div className="flex gap-3 pt-4">
                <button type="submit" className="flex-1 rounded-full bg-violet py-3 font-bold text-white hover:bg-violet-dark">تأكيد وإرسال الطلب</button>
                <button type="button" onClick={closeModal} className="rounded-full bg-mist px-6 py-3 font-medium text-ink hover:bg-line">إلغاء</button>
              </div>
            </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
