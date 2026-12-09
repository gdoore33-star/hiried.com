'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import { loginWithCode } from '@/app/company/actions';
import type { FormState } from '@/app/auth/actions';
import { AuthShell, Field, FormMessage, buttonClass, inputClass } from '@/app/auth/ui';

export default function CompanyLoginPage() {
  const [state, action, pending] = useActionState<FormState, FormData>(loginWithCode, undefined);

  return (
    <AuthShell title="دخول الشركات" subtitle="أدخلوا الكود اللي وصلكم من إدارة Hiried">
      <form action={action} className="space-y-4">
        <Field label="كود الدخول">
          <input
            name="code"
            required
            autoComplete="one-time-code"
            autoCapitalize="characters"
            spellCheck={false}
            dir="ltr"
            placeholder="HR-XXXX-XXXX"
            className={`${inputClass} text-center font-mono text-lg tracking-widest`}
          />
        </Field>
        <FormMessage error={state?.error} />
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? 'جاري الدخول...' : 'دخول'}
        </button>
        <p className="text-center text-sm text-muted">
          ما عندكم كود؟ <Link href="/company/request" className="text-violet hover:text-violet-dark">اطلبوا تعاقد</Link>
        </p>
      </form>
    </AuthShell>
  );
}
