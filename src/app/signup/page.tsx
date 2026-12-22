import { Suspense } from 'react';
import { AuthShell } from '@/app/auth/ui';
import { RedirectIfSignedIn } from '@/app/auth/redirect-if-signed-in';
import { SignupForm } from './signup-form';

export default function SignupPage() {
  return (
    <AuthShell title="auth.signupTitle" subtitle="auth.signupSub">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <SignupForm />
    </AuthShell>
  );
}
