'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import { requestContract } from '@/app/company/actions';
import type { FormState } from '@/app/auth/actions';
import { AuthShell, Field, FormMessage, buttonClass, inputClass } from '@/app/auth/ui';

export default function CompanyRequestPage() {
  const [state, action, pending] = useActionState<FormState, FormData>(requestContract, undefined);

  return (
    <AuthShell title="تعاقد مع Hiried" subtitle="اسم الشركة وإيميلها بس، ونرسل لكم كود الدخول بعد الموافقة">
      {state?.message ? (
        <div className="space-y-4 text-center">
          <FormMessage message={state.message} />
          <Link href="/" className="text-sm text-violet hover:text-violet-dark">العودة للرئيسية</Link>
        </div>
      ) : (
        <form action={action} className="space-y-4">
          <Field label="اسم الشركة">
            <input name="company_name" required maxLength={150} autoComplete="organization" className={inputClass} />
          </Field>
          <Field label="إيميل الشركة">
            <input name="email" type="email" required autoComplete="email" dir="ltr" className={inputClass} />
          </Field>
          <FormMessage error={state?.error} />
          <button type="submit" disabled={pending} className={buttonClass}>
            {pending ? 'جاري الإرسال...' : 'إرسال الطلب'}
          </button>
          <p className="text-center text-sm text-muted">
            عندكم كود؟ <Link href="/company/login" className="text-violet hover:text-violet-dark">ادخلوا هنا</Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
