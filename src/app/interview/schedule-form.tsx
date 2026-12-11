'use client';
import { useActionState, useState } from 'react';
import Link from 'next/link';
import { cancelInterview, scheduleInterview, type InterviewState } from './actions';

type Upcoming = { id: string; whenText: string } | null;

const input = 'min-h-[44px] rounded-xl border border-line bg-mist px-3 text-sm text-ink focus:border-violet focus:outline-none';

// Schedule (or show / cancel) the video interview for one application.
export function InterviewControl({ applicationId, upcoming, minValue }: { applicationId: string; upcoming: Upcoming; minValue: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<InterviewState, FormData>(scheduleInterview, undefined);

  if (upcoming) {
    return (
      <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-sky/40 px-3 py-2 text-sm">
        <span>مقابلة: <b>{upcoming.whenText}</b></span>
        <Link href={`/interview/${upcoming.id}`} className="rounded-full bg-ink px-4 py-2 font-bold text-sky">ادخل</Link>
        <form action={cancelInterview}>
          <input type="hidden" name="interview_id" value={upcoming.id} />
          <button type="submit" className="rounded-full px-3 py-2 text-[#BE123C] hover:underline">إلغاء</button>
        </form>
      </div>
    );
  }

  if (!open && !state?.message) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="rounded-full border border-violet px-5 py-2.5 text-sm font-bold text-violet hover:bg-mist">
        حدد مقابلة مرئية
      </button>
    );
  }

  return (
    <form action={action} className="flex w-full flex-wrap items-center gap-2 rounded-2xl bg-mist p-3">
      <input type="hidden" name="application_id" value={applicationId} />
      <label className="sr-only" htmlFor={`when-${applicationId}`}>الموعد</label>
      <input id={`when-${applicationId}`} name="when" type="datetime-local" required min={minValue} className={input} />
      <label className="sr-only" htmlFor={`dur-${applicationId}`}>المدة</label>
      <select id={`dur-${applicationId}`} name="duration" defaultValue="30" className={input}>
        <option value="30">٣٠ دقيقة</option>
        <option value="45">٤٥ دقيقة</option>
        <option value="60">ساعة</option>
      </select>
      <button type="submit" disabled={pending} className="min-h-[44px] rounded-full bg-violet px-5 text-sm font-bold text-white hover:bg-violet-dark disabled:opacity-60">
        {pending ? '...' : 'حدد الموعد'}
      </button>
      <span className="w-full text-xs text-muted">الوقت بتوقيت السعودية. بيوصل المتقدم إيميل بالموعد، وتذكير قبلها بنص ساعة.</span>
      {state?.error && <p role="alert" className="w-full text-sm text-[#BE123C]">{state.error}</p>}
      {state?.message && <p role="status" className="w-full text-sm text-[#047857]">{state.message}</p>}
    </form>
  );
}
