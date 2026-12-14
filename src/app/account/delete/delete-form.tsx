'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import { deleteMyAccount, type SaveState } from '../actions';

export function DeleteForm() {
  const [state, action, pending] = useActionState<SaveState, FormData>(deleteMyAccount, undefined);
  return (
    <form action={action} className="space-y-5 rounded-[28px] border border-[#FECACA] bg-paper p-7">
      <h1 className="text-3xl font-bold">حذف حسابي</h1>
      <p className="leading-relaxed text-muted">
        بينحذف نهائياً: حسابك، وسيرتك الذاتية، وصورتك، وكل طلبات التقديم، والوظائف المحفوظة، والمقابلات المجدولة. وما نقدر نرجعها بعد الحذف.
      </p>
      <label className="block space-y-1.5">
        <span className="text-sm text-muted">للتأكيد اكتب كلمة <b className="text-ink">احذف</b></span>
        <input name="confirm" required autoComplete="off" className="w-full rounded-xl border border-line bg-mist px-4 py-3 focus:border-[#BE123C] focus:outline-none" />
      </label>
      {state?.error && <p role="alert" className="text-sm text-[#BE123C]">{state.error}</p>}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className="rounded-full bg-[#BE123C] px-8 py-3 font-bold text-white disabled:opacity-60">
          {pending ? 'جاري الحذف...' : 'احذف حسابي نهائياً'}
        </button>
        <Link href="/account" className="text-muted hover:text-ink">رجوع</Link>
      </div>
    </form>
  );
}
