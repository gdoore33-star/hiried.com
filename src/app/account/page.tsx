import { Suspense } from 'react';
import Link from 'next/link';
import { requireRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { SiteHeader, BoldShapes } from '@/app/site-header';
import { SignOutButton } from '@/app/auth/signout-button';
import { PhotoUpload } from '@/app/photo-upload';
import { saveAvatar } from './actions';
import { STAGES, stageInfo, stageStep } from '@/lib/track';
import { cleanCv } from '@/lib/cv';
import { computeMatch, matchClass } from '@/lib/match';
import { SavedJobButton } from '@/app/saved-job-button';
import { fmtDateTimeAr } from '@/lib/email';
import { nowMs } from '@/lib/codes';

type AppRow = {
  id: string;
  stage: string;
  created_at: string;
  stage_updated_at: string;
  feedback: string | null;
  jobs: { id: string; title: string; companies: { name: string } | null } | null;
};

type JobLite = {
  id: string; title: string; city: string | null; job_type: string | null; education: string | null;
  skills: string[] | null; experience_years: number | null; companies: { name: string } | null;
};

const shortDate = (iso: string) => new Date(iso).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' });

// Hiried Track: where the application is now, as a row of steps.
function TrackSteps({ stage }: { stage: string }) {
  const steps = STAGES.filter((s) => s.value !== 'rejected');
  const current = stage === 'rejected' ? -1 : stageStep(stage);
  return (
    <ol className="mt-3 flex flex-wrap gap-1.5" aria-label="مراحل الطلب">
      {steps.map((s, i) => (
        <li key={s.value} aria-current={i === current ? 'step' : undefined}
          className={`rounded-full px-2.5 py-1 text-xs ${i === current ? 'bg-violet font-bold text-white' : i < current ? 'bg-[#EDE9FE] text-violet-dark' : 'bg-mist text-muted'}`}>
          {i < current ? '✓ ' : ''}{s.label}
        </li>
      ))}
    </ol>
  );
}

async function AccountHome() {
  const user = await requireRole('applicant');
  const supabase = await createClient();

  const [{ data: cvRow }, { data: apps }, { data: profile }, { data: ivs }, { data: savedData }, { data: openJobs }] = await Promise.all([
    supabase.from('cvs').select('*').eq('user_id', user.id).maybeSingle(),
    supabase
      .from('applications')
      .select('id, stage, created_at, stage_updated_at, feedback, jobs(id, title, companies(name))')
      .eq('applicant_id', user.id)
      .order('created_at', { ascending: false }),
    supabase.from('profiles').select('avatar_url').eq('id', user.id).maybeSingle(),
    supabase
      .from('interviews')
      .select('id, scheduled_at, duration_minutes, companies(name), applications(jobs(title))')
      .eq('applicant_id', user.id)
      .eq('status', 'scheduled')
      .order('scheduled_at'),
    supabase.from('saved_jobs').select('job_id, jobs(id, title, is_open, companies(name))').eq('user_id', user.id).order('created_at', { ascending: false }),
    supabase.from('jobs').select('id, title, city, job_type, education, skills, experience_years, companies(name)').eq('is_open', true).order('created_at', { ascending: false }).limit(150),
  ]);
  const { data: myInvites } = await supabase
    .from('session_invites').select('session_id, position, status').eq('applicant_id', user.id).eq('status', 'invited');
  // Session details through the server key, only for this user's own invites.
  const { data: sessionRows } = (myInvites ?? []).length
    ? await createAdminClient().from('interview_sessions')
        .select('id, starts_at, ends_at, status, jobs(title), companies(name)').in('id', (myInvites ?? []).map((i) => i.session_id))
    : { data: [] };
  const sessionById = new Map((sessionRows ?? []).map((r: { id: string }) => [r.id, r]));
  const sessionInvites = (myInvites ?? []).map((i) => ({ ...i, interview_sessions: sessionById.get(i.session_id) ?? null }));
  const cv = cvRow ? { ...cleanCv(cvRow), years_experience: (cvRow as { years_experience?: number | null }).years_experience ?? null } : null;
  const now = nowMs();
  const interviews = ((ivs ?? []) as unknown as {
    id: string; scheduled_at: string; duration_minutes: number;
    companies: { name: string } | null; applications: { jobs: { title: string } | null } | null;
  }[]).filter((iv) => new Date(iv.scheduled_at).getTime() + (iv.duration_minutes + 60) * 60000 > now);
  const sessionDays = ((sessionInvites ?? []) as unknown as {
    session_id: string; position: number;
    interview_sessions: { starts_at: string; ends_at: string; status: string; jobs: { title: string } | null; companies: { name: string } | null } | null;
  }[]).filter((x) => x.interview_sessions?.status === 'scheduled' && new Date(x.interview_sessions.ends_at).getTime() + 3600000 > now);
  const applications = (apps ?? []) as unknown as AppRow[];
  const applied = new Set(applications.map((a) => a.jobs?.id));
  const saved = ((savedData ?? []) as unknown as { job_id: string; jobs: { id: string; title: string; is_open: boolean; companies: { name: string } | null } | null }[])
    .filter((x) => x.jobs);
  const suggestions = cv
    ? ((openJobs ?? []) as unknown as JobLite[])
        .filter((j) => !applied.has(j.id))
        .map((j) => ({ j, m: computeMatch(j, cv) }))
        .filter((x) => x.m.score >= 50)
        .sort((x, y) => y.m.score - x.m.score)
        .slice(0, 4)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-4xl font-bold">حسابي</h1>
          <p dir="ltr" className="mt-1 text-right text-muted">{user.email}</p>
        </div>
        <SignOutButton />
      </div>

      {sessionDays.length > 0 && (
        <section className="rounded-[28px] bg-sky p-7 text-sky-ink">
          <h2 className="text-2xl font-bold">دعوات المقابلة</h2>
          <ul className="mt-4 space-y-3">
            {sessionDays.map((x) => (
              <li key={x.session_id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/70 p-4">
                <div>
                  <p className="font-bold text-ink">{x.interview_sessions?.jobs?.title ?? 'وظيفة'} · {x.interview_sessions?.companies?.name ?? ''}</p>
                  <p className="text-sm">{fmtDateTimeAr(new Date(x.interview_sessions!.starts_at))} · دورك رقم {x.position}</p>
                </div>
                <Link href={`/session/${x.session_id}`} className="rounded-full bg-ink px-5 py-2.5 font-bold text-sky">صالة الانتظار</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {interviews.length > 0 && (
        <section className="rounded-[28px] bg-sky p-7 text-sky-ink">
          <h2 className="text-2xl font-bold">مقابلاتي المرئية</h2>
          <ul className="mt-4 space-y-3">
            {interviews.map((iv) => (
              <li key={iv.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/70 p-4">
                <div>
                  <p className="font-bold text-ink">{iv.applications?.jobs?.title ?? 'وظيفة'} · {iv.companies?.name ?? ''}</p>
                  <p className="text-sm">{fmtDateTimeAr(new Date(iv.scheduled_at))}</p>
                </div>
                <Link href={`/interview/${iv.id}`} className="rounded-full bg-ink px-5 py-2.5 font-bold text-sky">ادخل المقابلة</Link>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm">الغرفة تفتح قبل الموعد بـ ١٥ دقيقة. جرّب الكاميرا والمايك قبل الدخول.</p>
        </section>
      )}

      <PhotoUpload bucket="avatars" current={profile?.avatar_url ?? null} label="صورتك الشخصية" save={saveAvatar} />

      <section className="rounded-[28px] bg-violet p-7 text-white">
        <h2 className="text-2xl font-bold">سيرتك الذاتية</h2>
        {cv ? (
          <>
            <p className="mt-2 text-[#EDE9FE]">{cv.full_name}{cv.headline ? ` · ${cv.headline}` : ''}</p>
            <p className="mt-1 text-sm text-[#EDE9FE]">جاهزة، وتنرفق تلقائياً مع كل طلب تقديم.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/account/cv" className="rounded-full bg-white px-6 py-3 font-bold text-ink hover:bg-[#EDE9FE]">شوف سيرتك</Link>
              <Link href="/account/cv/edit" className="rounded-full bg-ink px-6 py-3 font-bold text-sky hover:bg-[#2A2550]">عدّل البيانات</Link>
            </div>
          </>
        ) : (
          <>
            <p className="mt-2 leading-relaxed text-[#EDE9FE]">
              كمّل بياناتك (الشهادات، الخبرات، الدورات، اللغات والمهارات) ونطلّع لك سيرة ذاتية احترافية تقدّم فيها على الوظائف.
            </p>
            <Link href="/account/cv/edit" className="mt-5 inline-block rounded-full bg-white px-6 py-3 font-bold text-ink hover:bg-[#EDE9FE]">
              كمّل بياناتك
            </Link>
          </>
        )}
      </section>

      <section className="rounded-[28px] border border-line bg-paper p-7">
        <h2 className="mb-4 text-2xl font-bold">طلباتي</h2>
        {applications.length === 0 ? (
          <p className="text-muted">
            ما قدّمت على أي وظيفة للحين. <Link href="/#jobs" className="text-violet hover:text-violet-dark">تصفّح الوظائف</Link>
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {applications.map((a) => {
              const st = stageInfo(a.stage);
              return (
                <li key={a.id} className="py-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-bold">{a.jobs?.title ?? 'وظيفة'}</p>
                      <p className="text-sm text-muted">
                        {a.jobs?.companies?.name ? `${a.jobs.companies.name} · ` : ''}قدّمت {shortDate(a.created_at)} · آخر تحديث {shortDate(a.stage_updated_at ?? a.created_at)}
                      </p>
                    </div>
                    <span className={`rounded-full px-4 py-1.5 text-sm font-medium ${st.cls}`}>{st.label}</span>
                  </div>
                  <TrackSteps stage={a.stage} />
                  {a.feedback && (
                    <p className="mt-3 whitespace-pre-line rounded-2xl bg-mist p-3 text-sm leading-relaxed">
                      <b>رسالة من الشركة:</b> {a.feedback}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {suggestions.length > 0 && (
        <section className="rounded-[28px] border border-line bg-paper p-7">
          <h2 className="text-2xl font-bold">وظائف تناسبك</h2>
          <p className="mb-4 mt-1 text-sm text-muted">حسب مهاراتك ومؤهلك وخبرتك ومدينتك في سيرتك.</p>
          <ul className="divide-y divide-line">
            {suggestions.map(({ j, m }) => (
              <li key={j.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="min-w-0">
                  <Link href={`/jobs/${j.id}`} className="font-bold hover:text-violet">{j.title}</Link>
                  <p className="text-sm text-muted">{[j.companies?.name, j.city, j.job_type].filter(Boolean).join(' · ')}</p>
                  {m.good[0] && <p className="text-xs text-[#166534]">✓ {m.good[0]}</p>}
                </div>
                <span className={`rounded-full px-3 py-1.5 text-sm font-bold ${matchClass(m.score)}`}>توافق {m.score.toLocaleString('ar-SA')}٪</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-[28px] border border-line bg-paper p-7">
        <h2 className="mb-4 text-2xl font-bold">وظائف محفوظة</h2>
        {saved.length === 0 ? (
          <p className="text-muted">اضغط ♡ على أي وظيفة عشان تحفظها هنا.</p>
        ) : (
          <ul className="divide-y divide-line">
            {saved.map(({ jobs: j }) => (
              <li key={j!.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <Link href={`/jobs/${j!.id}`} className="font-bold hover:text-violet">{j!.title}</Link>
                  <p className="text-sm text-muted">{j!.companies?.name}{j!.is_open ? '' : ' · مغلقة'}</p>
                </div>
                <SavedJobButton jobId={j!.id} initialSaved />
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-center text-sm text-muted">
        <Link href="/privacy" className="hover:text-ink">سياسة الخصوصية</Link> ·{' '}
        <Link href="/account/delete" className="text-[#BE123C] hover:underline">حذف حسابي</Link>
      </p>
    </div>
  );
}

export default function AccountPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-paper text-ink">
      <BoldShapes />
      <SiteHeader />
      <div className="relative z-10 mx-auto max-w-3xl px-6 pb-20 pt-6">
        <Suspense fallback={<p className="text-muted">جاري التحميل...</p>}>
          <AccountHome />
        </Suspense>
      </div>
    </main>
  );
}
