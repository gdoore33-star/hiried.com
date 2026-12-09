import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getMyCompany, STATUS_LABELS } from '@/lib/company';
import { cleanCv } from '@/lib/cv';
import { CvSheetView } from '@/app/account/cv/cv-sheet';
import { PrintButton } from '@/app/account/cv/print-button';
import { StatusSelect } from '../../job-forms';

async function Applicant({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, company, active } = await getMyCompany();
  if (!company || !active) notFound();

  // RLS only returns applications to this company's jobs.
  const { data: app } = await supabase
    .from('applications')
    .select('id, applicant_id, status, job_id, jobs(title)')
    .eq('id', id)
    .maybeSingle();
  if (!app) notFound();

  const [{ data: cvData }, { data: profile }, { data: statuses }] = await Promise.all([
    supabase.from('cvs').select('*').eq('user_id', app.applicant_id).maybeSingle(),
    supabase.from('profiles').select('avatar_url').eq('id', app.applicant_id).maybeSingle(),
    supabase.rpc('application_statuses'),
  ]);
  const options = (Array.isArray(statuses) ? (statuses as string[]) : []).map((s) => ({ value: s, label: STATUS_LABELS[s] ?? s }));
  const jobTitle = (app.jobs as unknown as { title: string } | null)?.title;

  return (
    <>
      <div className="mx-auto mb-6 flex max-w-[820px] flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/company/jobs/${app.job_id}`} className="text-muted hover:text-ink">← المتقدمين على {jobTitle ?? 'الوظيفة'}</Link>
        <div className="flex flex-wrap items-center gap-3">
          {options.length > 0 && <StatusSelect applicationId={app.id} current={app.status} options={options} />}
          <PrintButton />
        </div>
      </div>
      {cvData ? (
        <CvSheetView cv={cleanCv(cvData)} email={(cvData as { email?: string | null }).email} avatarUrl={profile?.avatar_url ?? null} />
      ) : (
        <p className="text-center text-muted">المتقدم ما عبّى سيرته الذاتية.</p>
      )}
    </>
  );
}

export default function ApplicantPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="min-h-screen bg-mist px-4 py-8 text-ink print:bg-white print:p-0">
      <Suspense fallback={<p className="text-center text-muted">جاري التحميل...</p>}>
        <Applicant params={params} />
      </Suspense>
    </main>
  );
}
