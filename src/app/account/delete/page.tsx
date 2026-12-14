import { Suspense } from 'react';
import { requireRole } from '@/lib/auth';
import { SiteHeader } from '@/app/site-header';
import { DeleteForm } from './delete-form';

async function Gate() {
  await requireRole('applicant');
  return <DeleteForm />;
}

export default function DeleteAccountPage() {
  return (
    <main className="min-h-screen bg-paper text-ink">
      <SiteHeader />
      <div className="mx-auto max-w-lg px-6 pb-16 pt-4">
        <Suspense fallback={<p className="text-muted">جاري التحميل...</p>}>
          <Gate />
        </Suspense>
      </div>
    </main>
  );
}
