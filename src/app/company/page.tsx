import { Suspense } from 'react';
import Link from 'next/link';
import { getMyCompany } from '@/lib/company';
import { JOB_TYPE_OPTIONS } from '@/lib/jobs';
import { CompanyProfileForm } from './more-forms';
import { nowMs } from '@/lib/codes';
import { SignOutButton } from '@/app/auth/signout-button';
import { PhotoUpload } from '@/app/photo-upload';
import { saveLogo, toggleJob } from './actions';
import { NewJobForm } from './job-forms';
import { CompanyShell, card } from './ui';

const DAY = 24 * 60 * 60 * 1000;

type JobRow = { id: string; title: string; city: string | null; job_type: string | null; education: string | null; is_open: boolean; created_at: string };

async function Dashboard() {
  const { supabase, company, active } = await getMyCompany();

  if (!company || !active) {
    return (
      <div className={`${card} mx-auto max-w-lg space-y-4 text-center`}>
        <p className="text-xl font-bold">{company?.name ?? 'حساب الشركة'}</p>
        <p className="text-muted">
          {company?.status === 'suspended'
            ? 'تم إيقاف حساب الشركة. تواصلوا مع إدارة Hiried.'
            : 'انتهت مدة العقد. تواصلوا مع إدارة Hiried للتجديد.'}
        </p>
        <SignOutButton />
      </div>
    );
  }

  const [{ data: jobsData }, { data: appsData }] = await Promise.all([
    supabase.from('jobs').select('id, title, city, job_type, education, is_open, created_at').eq('company_id', company.id).order('created_at', { ascending: false }),
    supabase.from('applications').select('job_id, stage, created_at'),
  ]);
  const jobs = (jobsData ?? []) as JobRow[];
  const counts = new Map<string, number>();
  for (const a of appsData ?? []) counts.set(a.job_id, (counts.get(a.job_id) ?? 0) + 1);
  const totalApps = [...counts.values()].reduce((x, y) => x + y, 0);
  const waiting = (appsData ?? []).filter(
    (a: { stage: string; created_at: string }) => ['received', 'seen'].includes(a.stage) && nowMs() - new Date(a.created_at).getTime() > 3 * DAY,
  ).length;

  const daysLeft = Math.ceil((new Date(company.access_expires_at!).getTime() - nowMs()) / DAY);
  const expiry = new Date(company.access_expires_at!).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold">
              {company.name}
              {company.verified_at && <span title="شركة موثّقة" className="mr-2 align-middle text-2xl text-violet">✓</span>}
            </h1>
            <p className="mt-1 text-muted">
              لوحة الشركة · <Link href={`/companies/${company.id}`} className="text-violet hover:underline">صفحتكم العامة</Link>
            </p>
          </div>
        </div>
        <SignOutButton />
      </div>

      {waiting > 0 && (
        <p role="status" className="rounded-2xl border border-[#FCD34D] bg-[#FEF3C7] p-4 text-[#92400E]">
          عندكم {waiting.toLocaleString('ar-SA')} طلبات لها أكثر من ٣ أيام بدون رد. المتقدم يشوف حالة طلبه، فحدّثوها ولو باعتذار من القوالب الجاهزة.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className={card}>
          <p className="text-sm text-muted">وظائف منشورة</p>
          <p className="mt-1 text-4xl font-bold">{jobs.filter((j) => j.is_open).length.toLocaleString('ar-SA')}</p>
        </div>
        <div className={card}>
          <p className="text-sm text-muted">إجمالي المتقدمين</p>
          <p className="mt-1 text-4xl font-bold">{totalApps.toLocaleString('ar-SA')}</p>
        </div>
        <div className={`${card} ${daysLeft <= 7 ? 'border-[#FCD34D] bg-[#FEF3C7]' : ''}`}>
          <p className="text-sm text-muted">العقد ساري لين</p>
          <p className="mt-1 text-lg font-bold">{expiry}</p>
          <p className="text-sm text-muted">باقي {daysLeft.toLocaleString('ar-SA')} يوم</p>
        </div>
      </div>

      <section className={card}>
        <h2 className="mb-4 text-xl font-bold">شعار الشركة</h2>
        <PhotoUpload bucket="logos" current={company.logo_url} label="الشعار" save={saveLogo} round={false} />
        <p className="mt-2 text-sm text-muted">يطلع جنب وظائفكم في الموقع.</p>
      </section>

      <section className={card}>
        <h2 className="mb-4 text-xl font-bold">ملف الشركة والتوثيق</h2>
        <CompanyProfileForm profile={{
          description: company.description, website: company.website, city: company.city, cr_number: company.cr_number,
          verified: !!company.verified_at, requested: !!company.verification_requested_at,
        }} />
      </section>

      <section className={card}>
        <h2 className="mb-4 text-xl font-bold">انشروا وظيفة جديدة</h2>
        <NewJobForm types={JOB_TYPE_OPTIONS} />
      </section>

      <section className={card}>
        <h2 className="mb-2 text-xl font-bold">وظائفكم</h2>
        {jobs.length === 0 && <p className="py-4 text-muted">ما نشرتوا أي وظيفة للحين.</p>}
        <ul className="divide-y divide-line">
          {jobs.map((j) => (
            <li key={j.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div className="min-w-0">
                <p className="text-lg font-bold">{j.title}</p>
                <p className="text-sm text-muted">{[j.city, j.job_type, j.education].filter(Boolean).join(' · ') || '—'}</p>
                <div className="mt-1.5 flex flex-wrap gap-2 text-sm">
                  <span className={`rounded-full px-3 py-1 ${j.is_open ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-mist text-muted'}`}>
                    {j.is_open ? 'منشورة' : 'مغلقة'}
                  </span>
                  <span className="rounded-full bg-sky px-3 py-1 text-sky-ink">{(counts.get(j.id) ?? 0).toLocaleString('ar-SA')} متقدم</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link href={`/company/jobs/${j.id}`} className="rounded-full bg-violet px-5 py-2.5 text-sm font-bold text-white hover:bg-violet-dark">المتقدمين والتعديل</Link>
                <form action={toggleJob}>
                  <input type="hidden" name="job_id" value={j.id} />
                  <input type="hidden" name="open" value={j.is_open ? '0' : '1'} />
                  <button type="submit" className="rounded-full border border-line px-5 py-2.5 text-sm font-medium hover:border-violet">
                    {j.is_open ? 'أغلق الوظيفة' : 'أعد نشرها'}
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default function CompanyPage() {
  return (
    <CompanyShell>
      <Suspense fallback={<p className="text-muted">جاري التحميل...</p>}>
        <Dashboard />
      </Suspense>
    </CompanyShell>
  );
}
