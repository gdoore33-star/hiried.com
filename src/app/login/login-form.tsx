'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { login, type FormState } from '@/app/auth/actions';
import { Field, FormMessage, buttonClass, inputClass } from '@/app/auth/ui';

function Notice() {
  const params = useSearchParams();
  if (params.get('confirmed')) return <FormMessage message="تم تأكيد بريدك الإلكتروني، سجّل الدخول." />;
  if (params.get('error') === 'link') return <FormMessage error="الرابط غير صالح أو انتهت صلاحيته." />;
  return null;
}

function NextField() {
  const next = useSearchParams().get('next') ?? '';
  return <input type="hidden" name="next" value={next} />;
}

export function LoginForm({ withParams = false }: { withParams?: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(login, undefined);

  return (
    <form action={action} className="space-y-4">
      {withParams && <Notice />}
      {withParams && <NextField />}
      <Field label="البريد الإلكتروني">
        <input name="email" type="email" required autoComplete="email" dir="ltr" className={inputClass} />
      </Field>
      <Field label="كلمة المرور">
        <input name="password" type="password" required autoComplete="current-password" dir="ltr" className={inputClass} />
      </Field>
      <FormMessage error={state?.error} />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? 'جاري الدخول...' : 'تسجيل الدخول'}
      </button>
      <div className="flex justify-between text-sm">
        <Link href="/forgot-password" className="text-muted hover:text-ink">نسيت كلمة المرور؟</Link>
        <Link href="/signup" className="text-violet hover:text-violet-dark">إنشاء حساب جديد</Link>
      </div>
      <p className="text-center text-sm text-muted">
        شركة؟ <Link href="/company/login" className="text-violet hover:text-violet-dark">ادخلوا بالكود</Link>
      </p>
    </form>
  );
}
