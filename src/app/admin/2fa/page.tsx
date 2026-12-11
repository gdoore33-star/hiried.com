import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser, hasSecondStep } from '@/lib/auth';
import { TwoStepForm } from './two-step-form';

// Second step for admins: a 6-digit code from an authenticator app.
async function Gate() {
  const user = await getCurrentUser();
  if (!user) redirect('/admin/login');
  if (user.role !== 'admin') redirect('/');
  if (await hasSecondStep()) redirect('/admin');
  return <TwoStepForm />;
}

export default function TwoStepPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#171A26] p-6">
      <Suspense fallback={<p className="text-[#C4B5FD]">جاري التحميل...</p>}>
        <Gate />
      </Suspense>
    </main>
  );
}
