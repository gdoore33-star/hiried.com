import { Suspense } from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getCurrentUser, homeFor } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { meetingToken } from '@/lib/daily';
import { nowMs } from '@/lib/codes';
import { fmtDateTimeAr } from '@/lib/email';

type Interview = {
  id: string; room_name: string; room_url: string; scheduled_at: string; duration_minutes: number;
  status: string; company_id: string; applicant_id: string;
  companies: { name: string } | null;
  applications: { jobs: { title: string } | null } | null;
};

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto mt-16 max-w-lg space-y-4 rounded-[28px] border border-line bg-paper p-8 text-center">
      <h1 className="text-2xl font-bold">{title}</h1>
      <div className="leading-relaxed text-muted">{children}</div>
    </div>
  );
}

async function Room({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/interview/${id}`);

  // RLS: the applicant and the company see only their own interviews.
  const supabase = await createClient();
  const { data } = await supabase
    .from('interviews')
    .select('id, room_name, room_url, scheduled_at, duration_minutes, status, company_id, applicant_id, companies(name), applications(jobs(title))')
    .eq('id', id)
    .maybeSingle();
  const iv = data as unknown as Interview | null;
  if (!iv) notFound();

  const isApplicant = iv.applicant_id === user.id;
  const isCompany = user.role === 'company';
  if (!isApplicant && !isCompany) redirect(homeFor(user.role));

  const job = iv.applications?.jobs?.title ?? 'الوظيفة';
  const start = new Date(iv.scheduled_at);
  const opens = start.getTime() - 15 * 60 * 1000;
  const closes = start.getTime() + (iv.duration_minutes + 60) * 60 * 1000;
  const now = nowMs();
  const back = <Link href={homeFor(user.role)} className="text-violet hover:text-violet-dark">رجوع</Link>;

  if (iv.status === 'cancelled') return <Notice title="تم إلغاء هذه المقابلة">{back}</Notice>;
  if (now < opens) {
    return (
      <Notice title={`مقابلة: ${job}`}>
        <p>موعدها <b className="text-ink">{fmtDateTimeAr(start)}</b> (بتوقيت السعودية).</p>
        <p className="mt-2">الغرفة تفتح قبل الموعد بـ ١٥ دقيقة. ارجع لهذي الصفحة وقتها.</p>
        <p className="mt-4">{back}</p>
      </Notice>
    );
  }
  if (now > closes) return <Notice title="انتهى وقت هذه المقابلة">{back}</Notice>;

  // Display name for the call.
  const admin = createAdminClient();
  let name = 'Hiried';
  if (isApplicant) {
    const { data: cv } = await admin.from('cvs').select('full_name').eq('user_id', user.id).maybeSingle();
    name = cv?.full_name ?? 'المتقدم';
  } else {
    name = iv.companies?.name ?? 'الشركة';
  }
  const token = await meetingToken(iv.room_name, name, isCompany, Math.floor(closes / 1000));
  if (!token) return <Notice title="تعذر فتح غرفة المقابلة">حدّث الصفحة بعد شوي. {back}</Notice>;

  return (
    <div className="flex h-screen flex-col bg-ink">
      <div className="flex items-center justify-between px-4 py-3 text-white">
        <p className="font-bold">Hiried<span className="text-sky">.</span> <span className="font-normal text-[#C4B5FD]">· مقابلة: {job}</span></p>
        <Link href={homeFor(user.role)} className="text-sm text-sky hover:underline">خروج</Link>
      </div>
      <iframe
        title={`مقابلة ${job}`}
        src={`${iv.room_url}?t=${encodeURIComponent(token)}`}
        allow="camera; microphone; fullscreen; display-capture; autoplay"
        className="w-full flex-1 border-0"
      />
    </div>
  );
}

export default function InterviewPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="min-h-screen bg-mist text-ink">
      <Suspense fallback={<p className="p-10 text-center text-muted">جاري التحميل...</p>}>
        <Room params={params} />
      </Suspense>
    </main>
  );
}
