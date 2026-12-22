'use client';
import { useActionState, useState } from 'react';
import { ApplyModal } from '@/app/apply-modal';
import { REPORT_REASONS } from '@/lib/jobs';
import { reportJob, type ReportState } from './actions';
import { useT } from '@/lib/i18n/client';

export function ApplyButton({ jobId, title, company, challenge }: { jobId: string; title: string; company?: string | null; challenge?: string | null }) {
  const [open, setOpen] = useState(false);
  const { t } = useT();
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="rounded-full bg-violet px-10 py-4 text-lg font-bold text-white hover:bg-violet-dark">{t('job.apply')}</button>
      {open && <ApplyModal jobId={jobId} title={title} company={company} challenge={challenge} onClose={() => setOpen(false)} />}
    </>
  );
}

export function ReportJob({ jobId, signedIn }: { jobId: string; signedIn: boolean }) {
  const [state, action, pending] = useActionState<ReportState, FormData>(reportJob, undefined);
  const { t } = useT();
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-muted hover:text-ink">⚑ {t('rep.open')}</summary>
      {!signedIn ? (
        <p className="mt-3 text-muted">{t('rep.signIn')}</p>
      ) : state?.message ? (
        <p role="status" className="mt-3 text-[#047857]">{state.message}</p>
      ) : (
        <form action={action} className="mt-3 space-y-3 rounded-2xl bg-mist p-4">
          <input type="hidden" name="job_id" value={jobId} />
          <label className="block space-y-1.5"><span className="text-muted">{t('rep.reason')}</span>
            <select name="reason" required defaultValue="" className="w-full rounded-xl border border-line bg-paper px-4 py-3">
              <option value="" disabled>{t('rep.choose')}</option>
              {REPORT_REASONS.map((r) => <option key={r.value} value={r.value}>{t('rep.r.' + r.value)}</option>)}
            </select></label>
          <label className="block space-y-1.5"><span className="text-muted">{t('rep.details')}</span>
            <textarea name="details" rows={2} maxLength={1000} className="w-full rounded-xl border border-line bg-paper px-4 py-3" /></label>
          {state?.error && <p role="alert" className="text-[#BE123C]">{state.error}</p>}
          <button type="submit" disabled={pending} className="rounded-full bg-ink px-6 py-2.5 font-bold text-sky disabled:opacity-60">{pending ? '...' : t('rep.send')}</button>
        </form>
      )}
    </details>
  );
}
