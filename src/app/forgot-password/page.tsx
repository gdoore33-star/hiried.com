'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import { forgotPassword, type FormState } from '@/app/auth/actions';
import { AuthShell, Field, FormMessage, buttonClass, inputClass } from '@/app/auth/ui';

export default function ForgotPasswordPage() {
  const [state, action, pending] = useActionState<FormState, FormData>(forgotPassword, undefined);

  return (
    <AuthShell title="استعادة كلمة المرور" subtitle="أدخل بريدك وسنرسل لك رابطاً لتعيين كلمة مرور جديدة">
      <form action={action} className="space-y-4">
        <Field label="البريد الإلكتروني">
          <input name="email" type="email" required autoComplete="email" dir="ltr" className={inputClass} />
        </Field>
        <FormMessage error={state?.error} message={state?.message} />
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? 'جاري الإرسال...' : 'إرسال الرابط'}
        </button>
        <p className="text-sm text-center">
          <Link href="/login" className="text-slate-400 hover:text-white">العودة لتسجيل الدخول</Link>
        </p>
      </form>
    </AuthShell>
  );
}
