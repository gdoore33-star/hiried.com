'use client';
import { useActionState } from 'react';
import { login, type FormState } from '@/app/auth/actions';

const input = 'w-full rounded-xl border border-[#DDE0EA] bg-white px-4 py-3 focus:border-[#4F46E5] focus:outline-none';

// Separate sign-in for the admin panel. Not linked from the public site.
export default function AdminLoginPage() {
  const [state, action, pending] = useActionState<FormState, FormData>(login, undefined);
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#171A26] p-6">
      <form action={action} className="w-full max-w-sm space-y-4 rounded-2xl bg-[#F5F6FA] p-8 text-[#171A26]">
        <h1 className="text-center text-2xl font-bold">Hiried <span className="text-base font-medium text-[#4F46E5]">أدمن</span></h1>
        <input type="hidden" name="next" value="/admin" />
        <label className="block space-y-1.5">
          <span className="text-sm text-[#5B6075]">البريد الإلكتروني</span>
          <input name="email" type="email" required autoComplete="email" dir="ltr" className={input} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm text-[#5B6075]">كلمة المرور</span>
          <input name="password" type="password" required autoComplete="current-password" dir="ltr" className={input} />
        </label>
        {state?.error && <p role="alert" className="text-center text-sm text-[#B91C1C]">{state.error}</p>}
        <button type="submit" disabled={pending} className="min-h-[48px] w-full rounded-xl bg-[#4F46E5] font-bold text-white hover:bg-[#4338CA] disabled:opacity-60">
          {pending ? 'جاري الدخول...' : 'دخول'}
        </button>
      </form>
    </main>
  );
}
