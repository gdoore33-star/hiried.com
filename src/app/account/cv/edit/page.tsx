import { Suspense } from 'react';
import { requireRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { cleanCv, EMPTY_CV } from '@/lib/cv';
import { SiteHeader } from '@/app/site-header';
import { CvForm } from './cv-form';

async function EditCv() {
  const user = await requireRole('applicant');
  const supabase = await createClient();
  const [{ data: cv }, { data: profile }] = await Promise.all([
    supabase.from('cvs').select('*').eq('user_id', user.id).maybeSingle(),
    supabase.from('profiles').select('full_name, phone').eq('id', user.id).maybeSingle(),
  ]);
  const initial = cv
    ? cleanCv(cv)
    : { ...EMPTY_CV, full_name: profile?.full_name ?? '', phone: profile?.phone ?? '',
        education: [{ degree: '', school: '', year: '' }],
        experience: [{ title: '', company: '', period: '', details: '' }] };
  return <CvForm initial={initial} />;
}

export default function EditCvPage() {
  return (
    <main className="min-h-screen bg-mist text-ink">
      <SiteHeader />
      <div className="mx-auto max-w-3xl px-6 pb-20 pt-4">
        <h1 className="text-4xl font-bold">كمّل بياناتك</h1>
        <p className="mb-6 mt-2 text-muted">جاوب على الأسئلة، ونطلّع لك سيرة ذاتية احترافية جاهزة للتقديم.</p>
        <Suspense fallback={<p className="text-muted">جاري التحميل...</p>}>
          <EditCv />
        </Suspense>
      </div>
    </main>
  );
}
