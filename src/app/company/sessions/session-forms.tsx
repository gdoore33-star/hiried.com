'use client';
import { useActionState } from 'react';
import { createSession, inviteToSession, type SessionState } from './actions';

const input = 'min-h-[48px] w-full rounded-xl border border-line bg-mist px-4 text-ink focus:border-violet focus:outline-none';
const cap = 'text-sm text-muted';
const btn = 'rounded-full bg-violet px-8 py-3 font-bold text-white hover:bg-violet-dark disabled:opacity-60';

function Msg({ state }: { state: SessionState }) {
  if (state?.error) return <p role="alert" className="text-sm text-[#BE123C]">{state.error}</p>;
  if (state?.message) return <p role="status" className="text-sm text-[#047857]">{state.message}</p>;
  return null;
}

export function NewSessionForm({ jobId, minDate }: { jobId: string; minDate: string }) {
  const [state, action, pending] = useActionState<SessionState, FormData>(createSession, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="job_id" value={jobId} />
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block space-y-1.5"><span className={cap}>اليوم</span>
          <input type="date" name="date" required min={minDate} className={input} /></label>
        <label className="block space-y-1.5"><span className={cap}>من الساعة</span>
          <input type="time" name="from" required defaultValue="10:00" className={input} /></label>
        <label className="block space-y-1.5"><span className={cap}>إلى الساعة</span>
          <input type="time" name="to" required defaultValue="14:00" className={input} /></label>
      </div>
      <p className="text-xs text-muted">بتوقيت السعودية. بعدها تختارون المتقدمين اللي تبون تدعونهم.</p>
      <Msg state={state} />
      <button type="submit" disabled={pending} className={btn}>{pending ? 'جاري الإنشاء...' : 'أنشئ يوم المقابلات'}</button>
    </form>
  );
}

type Candidate = { id: string; name: string; score: number; tier: 'primary' | 'backup' | 'low' };

export function InviteForm({ sessionId, candidates }: { sessionId: string; candidates: Candidate[] }) {
  const [state, action, pending] = useActionState<SessionState, FormData>(inviteToSession, undefined);
  if (!candidates.length) return <p className="text-muted">كل المتقدمين مدعوين، أو ما فيه متقدمين للحين.</p>;
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="session_id" value={sessionId} />
      <ul className="max-h-80 space-y-2 overflow-y-auto">
        {candidates.map((c) => (
          <li key={c.id}>
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-mist p-3">
              <span className="flex items-center gap-3">
                <input type="checkbox" name="application_id" value={c.id} defaultChecked={c.tier === 'primary'} className="h-5 w-5 accent-[#7C3AED]" />
                <span className="font-medium">{c.name}</span>
              </span>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${c.tier === 'primary' ? 'bg-[#DCFCE7] text-[#166534]' : c.tier === 'backup' ? 'bg-[#FEF3C7] text-[#92400E]' : 'bg-paper text-muted'}`}>
                {c.tier === 'primary' ? 'أساسي' : c.tier === 'backup' ? 'احتياط' : 'منخفض'} · {c.score}٪
              </span>
            </label>
          </li>
        ))}
      </ul>
      <Msg state={state} />
      <button type="submit" disabled={pending} className={btn}>{pending ? 'جاري الإرسال...' : 'ادعُ المحددين'}</button>
    </form>
  );
}
