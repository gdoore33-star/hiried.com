'use client';
import { useActionState } from 'react';
import { resetPassword, type FormState } from '@/app/auth/actions';
import { AuthShell, Field, FormMessage, buttonClass, inputClass } from '@/app/auth/ui';

// Reached from the reset link in the email; the proxy requires the
// recovery session that the link creates.
export default function ResetPasswordPage() {
  const [state, action, pending] = useActionState<FormState, FormData>(resetPassword, undefined);

  return (
    <AuthShell title="كلمة مرور جديدة">
      <form action={action} className="space-y-4">
        <Field label="كلمة المرور الجديدة (8 أحرف على الأقل)">
          <input name="password" type="password" required minLength={8} autoComplete="new-password" dir="ltr" className={inputClass} />
        </Field>
        <Field label="تأكيد كلمة المرور">
          <input name="confirm_password" type="password" required minLength={8} autoComplete="new-password" dir="ltr" className={inputClass} />
        </Field>
        <FormMessage error={state?.error} />
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? 'جاري الحفظ...' : 'حفظ كلمة المرور'}
        </button>
      </form>
    </AuthShell>
  );
}
