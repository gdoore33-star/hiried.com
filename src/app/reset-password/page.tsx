'use client';
import { useActionState } from 'react';
import { resetPassword, type FormState } from '@/app/auth/actions';
import { AuthShell, Field, FormMessage, buttonClass, inputClass } from '@/app/auth/ui';
import { useT } from '@/lib/i18n/client';

// Reached from the reset link in the email; the proxy requires the
// recovery session that the link creates.
export default function ResetPasswordPage() {
  const [state, action, pending] = useActionState<FormState, FormData>(resetPassword, undefined);
  const { t } = useT();

  return (
    <AuthShell title="auth.resetTitle">
      <form action={action} className="space-y-4">
        <Field label="auth.newPassword">
          <input name="password" type="password" required minLength={8} autoComplete="new-password" dir="ltr" className={inputClass} />
        </Field>
        <Field label="auth.confirmPassword">
          <input name="confirm_password" type="password" required minLength={8} autoComplete="new-password" dir="ltr" className={inputClass} />
        </Field>
        <FormMessage error={state?.error} />
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? t('auth.saving') : t('auth.savePassword')}
        </button>
      </form>
    </AuthShell>
  );
}
