import { Suspense } from 'react';
import Link from 'next/link';
import { requireRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { SiteHeader, BoldShapes } from '@/app/site-header';
import { SignOutButton } from '@/app/auth/signout-button';
import { PhotoUpload } from '@/app/photo-upload';
import { saveAvatar } from './actions';
import { fmtDateTimeAr } from '@/lib/email';
import { nowMs } from '@/lib/codes';

const STATUS: Record<string, { text: string; cls: string }> = {
  received: { text: 'تم الاستلام', cls: 'bg-mist text-ink' },
  submitted: { text: 'تم الاستلام', cls: 'bg-mist text-ink' },
  pending: { text: 'تم الاستلام', cls: 'bg-mist text-ink' },
  new: { text: 'تم الاستلام', cls: 'bg-mist text-ink' },
  reviewing: { text: 'قيد المراجعة', cls: 'bg-[#FEF3C7] text-[#92400E]' },
  under_review: { text: 'قيد المراجعة', cls: 'bg-[#FEF3C7] text-[#92400E]' },
  interview: { text: 'مقابلة', cls: 'bg-sky text-sky-ink' },
  accepted: { text: 'مقبول', cls: 'bg-[#DCFCE7] text-[#166534]' },
  rejected: { text: 'مرفوض', cls: 'bg-[#FEE2E2] text-[#991B1B]' },
};

type AppRow = {
  id: string;
  status: string;
  created_at: string;
  jobs: { title: string; companies: { name: string } | null } | null;
};

async function AccountHome() {
  const user = await requireRole('applicant');
  const supabase = await createClient();

  const [{ data: cv }, { data: apps }, { data: profile }, { data: ivs }] = await Promise.all([
    supabase.from('cvs').select('full_name, headline, updated_at').eq('user_id', user.id).maybeSingle(),
    supabase
      .from('applications')
      .select('id, status, created_at, jobs(title, companies(name))')
      .eq('applicant_id', user.id)
      .order('created_at', { ascending: false }),
    supabase.from('profiles').select('avatar_url').eq('id', user.id).maybeSingle(),
    supabase
      .from('interviews')
      .select('id, scheduled_at, duration_minutes, companies(name), applications(jobs(title))')
      .eq('applicant_id', user.id)
      .eq('status', 'scheduled')
      .order('scheduled_at'),
  ]);
  const now = nowMs();
  const interviews = ((ivs ?? []) as unknown as {
    id: string; scheduled_at: string; duration_minutes: number;
    companies: { name: string } | null; applications: { jobs: { title: string } | null } | null;
  }[]).filter((iv) => new Date(iv.scheduled_at).getTime() + (iv.duration_minutes + 60) * 60000 > now);
  const applications = (apps ?? []) as unknown as AppRow[];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-4xl font-bold">حسابي</h1>
          <p dir="ltr" className="mt-1 text-right text-muted">{user.email}</p>
        </div>
        <SignOutButton />
      </div>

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
              const s = STATUS[a.status] ?? { text: a.status, cls: 'bg-mist text-ink' };
              return (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div>
                    <p className="font-bold">{a.jobs?.title ?? 'وظيفة'}</p>
                    <p className="text-sm text-muted">
                      {a.jobs?.companies?.name ? `${a.jobs.companies.name} · ` : ''}
                      {new Date(a.created_at).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                  <span className={`rounded-full px-4 py-1.5 text-sm font-medium ${s.cls}`}>{s.text}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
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
