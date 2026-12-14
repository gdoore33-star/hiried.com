import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getMyCompany } from '@/lib/company';
import { cleanCv } from '@/lib/cv';
import { computeMatch, matchClass } from '@/lib/match';
import { stageInfo } from '@/lib/track';
import { nowMs } from '@/lib/codes';
import { fmtDateTimeAr } from '@/lib/email';
import { CvSheetView } from '@/app/account/cv/cv-sheet';
import { PrintButton } from '@/app/account/cv/print-button';
import { InterviewControl } from '@/app/interview/schedule-form';
import { markSeen } from '../../actions';
import { StageForm } from '../../job-forms';
import { EvaluationForm, type Evaluation } from '../../more-forms';

const box = 'rounded-[28px] border border-line bg-paper p-6 print:hidden';

type Job = {
  title: string; city: string | null; job_type: string | null; education: string | null;
  skills: string[] | null; experience_years: number | null; interview_questions: string[] | null; challenge: string | null;
};

async function Applicant({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, company, active } = await getMyCompany();
  if (!company || !active) notFound();

  // RLS only returns applications to this company's jobs.
  const { data: app } = await supabase
    .from('applications')
    .select('id, applicant_id, stage, stage_updated_at, feedback, challenge_answer, job_id, jobs(title, city, job_type, education, skills, experience_years, interview_questions, challenge)')
    .eq('id', id)
    .maybeSingle();
  if (!app) notFound();
  await markSeen(app.id);
  const stage = app.stage === 'received' ? 'seen' : app.stage;

  const [{ data: cvData }, { data: profile }, { data: evaluation }, { data: ivData }] = await Promise.all([
    supabase.from('cvs').select('*').eq('user_id', app.applicant_id).maybeSingle(),
    supabase.from('profiles').select('avatar_url').eq('id', app.applicant_id).maybeSingle(),
    supabase.from('evaluations').select('scores, answers, recommendation, notes').eq('application_id', app.id).maybeSingle(),
    supabase.from('interviews').select('id, scheduled_at, duration_minutes').eq('application_id', app.id).eq('status', 'scheduled'),
  ]);
  const job = app.jobs as unknown as Job | null;
  const cv = cvData ? cleanCv(cvData) : null;
  const match = job ? computeMatch(job, cv ? { ...cv, years_experience: (cvData as { years_experience?: number | null }).years_experience } : null) : null;

  const now = nowMs();
  const iv = (ivData ?? []).find((x: { scheduled_at: string; duration_minutes: number }) => new Date(x.scheduled_at).getTime() + (x.duration_minutes + 60) * 60000 > now);
  const minValue = new Date(now + 3 * 3600000 + 15 * 60000).toISOString().slice(0, 16);

  return (
    <div className="mx-auto max-w-[820px] space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/company/jobs/${app.job_id}`} className="text-muted hover:text-ink">← المتقدمين على {job?.title ?? 'الوظيفة'}</Link>
        <PrintButton />
      </div>

      <div className="grid gap-6 md:grid-cols-2 print:hidden">
        {match && (
          <section className={box}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold">التوافق مع الوظيفة</h2>
              <span className={`rounded-full px-4 py-1.5 text-lg font-bold ${matchClass(match.score)}`}>{match.score.toLocaleString('ar-SA')}٪</span>
            </div>
            <ul className="mt-3 space-y-1.5 text-sm">
              {match.good.map((g) => <li key={g} className="text-[#166534]">✓ {g}</li>)}
              {match.gaps.map((g) => <li key={g} className="text-muted">• {g}</li>)}
            </ul>
            <p className="mt-3 text-xs text-muted">للاسترشاد فقط، ما نستبعد أحد تلقائياً.</p>
          </section>
        )}
        <section className={box}>
          <h2 className="text-lg font-bold">المقابلة المرئية</h2>
          <div className="mt-3">
            <InterviewControl applicationId={app.id} upcoming={iv ? { id: iv.id, whenText: fmtDateTimeAr(new Date(iv.scheduled_at)) } : null} minValue={minValue} />
          </div>
        </section>
      </div>

      <section className={box}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">مرحلة الطلب (Hiried Track)</h2>
          <span className={`rounded-full px-3 py-1 text-sm ${stageInfo(stage).cls}`}>
            المتقدم يشوف: {stageInfo(stage).label}
          </span>
        </div>
        <StageForm applicationId={app.id} current={stage} />
        {app.feedback && <p className="mt-4 rounded-2xl bg-mist p-3 text-sm"><b>آخر رسالة انرسلت:</b> {app.feedback}</p>}
      </section>

      {job?.challenge && (
        <section className={box}>
          <h2 className="text-lg font-bold">الاختبار العملي</h2>
          <p className="mt-2 text-sm text-muted">{job.challenge}</p>
          <p className="mt-3 whitespace-pre-line rounded-2xl bg-mist p-4 leading-relaxed">{app.challenge_answer || 'ما جاوب على الاختبار.'}</p>
        </section>
      )}

      <section className={box}>
        <h2 className="mb-1 text-lg font-bold">تقييم المقابلة</h2>
        <p className="mb-4 text-sm text-muted">ما يشوفه المتقدم. يساعدكم تقارنون بين المرشحين.</p>
        <EvaluationForm applicationId={app.id} questions={job?.interview_questions ?? []} initial={evaluation as Evaluation} />
      </section>

      {cv ? (
        <CvSheetView cv={cv} email={(cvData as { email?: string | null }).email} avatarUrl={profile?.avatar_url ?? null} />
      ) : (
        <p className="text-center text-muted">المتقدم ما عبّى سيرته الذاتية.</p>
      )}
    </div>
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
