import { Suspense } from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { nowMs } from '@/lib/codes';
import { fmtDateTimeAr } from '@/lib/email';

// The applicant's waiting room for an interview day.
async function WaitingRoom({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/session/${id}`);
  const supabase = await createClient();
  const { data: invite } = await supabase
    .from('session_invites').select('position, status').eq('session_id', id).eq('applicant_id', user.id).maybeSingle();
  if (!invite) notFound();
  // The invite above (RLS: own rows only) proves access; load the session with the server key.
  const { data: session } = await createAdminClient()
    .from('interview_sessions').select('starts_at, ends_at, room_url, status, jobs(title), companies(name)').eq('id', id).maybeSingle();
  if (!session) notFound();

  const job = (session.jobs as unknown as { title: string } | null)?.title ?? 'الوظيفة';
  const companyName = (session.companies as unknown as { name: string } | null)?.name ?? '';
  const start = new Date(session.starts_at);
  const end = new Date(session.ends_at);
  const now = nowMs();
  const endTime = end.toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Riyadh' });
  const open = session.status === 'scheduled' && now >= start.getTime() - 15 * 60000 && now <= end.getTime() + 3600000;

  const box = 'mx-auto mt-10 max-w-lg space-y-4 rounded-[28px] border border-line bg-paper p-8 text-center';
  if (session.status === 'cancelled') return <div className={box}><h1 className="text-2xl font-bold">تم إلغاء هذه المقابلة</h1><Link href="/account" className="text-violet">رجوع</Link></div>;
  if (invite.status === 'done') return <div className={box}><h1 className="text-2xl font-bold">انتهت مقابلتك، شكراً لك</h1><p className="text-muted">بيوصلك أي تحديث على طلبك بالإيميل وفي حسابك.</p><Link href="/account" className="text-violet">حسابي</Link></div>;
  if (!open) {
    return (
      <div className={box}>
        <h1 className="text-2xl font-bold">مقابلة: {job}</h1>
        <p className="text-muted">{companyName}</p>
        <p>{now < start.getTime() ? <>الموعد <b>{fmtDateTimeAr(start)}</b> حتى {endTime}. صالة الانتظار تفتح قبل البداية بـ ١٥ دقيقة.</> : 'انتهى وقت هذه الجلسة.'}</p>
        <p className="rounded-2xl bg-mist p-3">دورك رقم <b>{invite.position}</b></p>
        <Link href="/account" className="text-violet">رجوع</Link>
      </div>
    );
  }
  return (
    <div className="flex h-screen flex-col bg-ink">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-white">
        <p className="font-bold">Hiried<span className="text-sky">.</span> <span className="font-normal text-[#C4B5FD]">· {job} · {companyName}</span></p>
        <p className="text-sm text-sky">دورك رقم {invite.position} · اكتب اسمك واضغط <b>Ask to join</b>، وانتظر حتى يدخلك فريق التوظيف</p>
      </div>
      <iframe title={`صالة انتظار ${job}`} src={session.room_url}
        allow="camera; microphone; fullscreen; display-capture; autoplay" className="w-full flex-1 border-0" />
    </div>
  );
}

export default function SessionWaitingPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="min-h-screen bg-mist text-ink">
      <Suspense fallback={<p className="p-10 text-center text-muted">جاري التحميل...</p>}>
        <WaitingRoom params={params} />
      </Suspense>
    </main>
  );
}
