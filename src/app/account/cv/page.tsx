import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { cleanCv } from '@/lib/cv';
import { CvSheetView } from './cv-sheet';
import { PrintButton } from './print-button';

async function CvSheet() {
  const user = await requireRole('applicant');
  const supabase = await createClient();
  const [{ data }, { data: profile }] = await Promise.all([
    supabase.from('cvs').select('*').eq('user_id', user.id).maybeSingle(),
    supabase.from('profiles').select('avatar_url').eq('id', user.id).maybeSingle(),
  ]);
  if (!data) redirect('/account/cv/edit');
  return <CvSheetView cv={cleanCv(data)} email={user.email} avatarUrl={profile?.avatar_url ?? null} />;
}

export default function CvPage() {
  return (
    <main className="min-h-screen bg-mist px-4 py-8 text-ink print:bg-white print:p-0">
      <div className="mx-auto mb-6 flex max-w-[820px] flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/account" className="text-muted hover:text-ink">← حسابي</Link>
        <div className="flex gap-3">
          <Link href="/account/cv/edit" className="rounded-full border border-line bg-white px-6 py-3 font-medium hover:border-violet">عدّل</Link>
          <PrintButton />
        </div>
      </div>
      <Suspense fallback={<p className="text-center text-muted">جاري التحميل...</p>}>
        <CvSheet />
      </Suspense>
    </main>
  );
}
