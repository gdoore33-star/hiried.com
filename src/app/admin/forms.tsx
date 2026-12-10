'use client';
import { useActionState, useState } from 'react';
import {
  approveRequest,
  extendCompany,
  regenerateCode,
  rejectRequest,
  setCompanySuspended,
  type AdminState,
} from './actions';

const PERIODS = [
  { days: 90, label: '٣ شهور (تجريبي)' },
  { days: 30, label: 'شهر' },
  { days: 180, label: '٦ شهور' },
  { days: 365, label: 'سنة' },
];

const selectClass = 'min-h-[44px] rounded-[10px] border border-[#DDE0EA] bg-white px-3 text-sm';
const primaryBtn = 'min-h-[44px] rounded-[10px] bg-[#4F46E5] px-4 text-sm font-medium text-white hover:bg-[#4338CA] disabled:opacity-60';
const softBtn = 'min-h-[44px] rounded-[10px] bg-[#F1F2F6] px-4 text-sm text-[#171A26] hover:bg-[#E4E6EE]';

// Shows a freshly made code once, with a copy button.
function CodeReveal({ state }: { state: AdminState }) {
  const [copied, setCopied] = useState(false);
  if (!state?.code) return null;
  return (
    <div role="status" className="mt-3 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] p-4">
      <p className="text-sm text-[#3730A3]">
        {state.emailed
          ? `✓ انرسل كود الدخول على إيميل ${state.companyName}. وهذا هو للاحتياط، ما راح يظهر مرة ثانية:`
          : `كود الدخول لـ ${state.companyName}. ما قدرنا نرسله بالإيميل، فانسخوه وأرسلوه للشركة الحين، ما راح يظهر مرة ثانية:`}
      </p>
      <div className="mt-2 flex items-center gap-3">
        <code dir="ltr" className="rounded-lg bg-white px-3 py-2 font-mono text-lg font-bold tracking-widest">{state.code}</code>
        <button
          type="button"
          className={softBtn}
          onClick={() => {
            navigator.clipboard?.writeText(state.code!).then(() => setCopied(true), () => {});
          }}
        >
          {copied ? 'تم النسخ' : 'نسخ'}
        </button>
      </div>
    </div>
  );
}

function Feedback({ state }: { state: AdminState }) {
  if (state?.error) return <p role="alert" className="mt-2 text-sm text-[#B91C1C]">{state.error}</p>;
  if (state?.message) return <p role="status" className="mt-2 text-sm text-[#166534]">{state.message}</p>;
  return null;
}

export function RequestRow({ id, name, email, date }: { id: string; name: string; email: string; date: string }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(approveRequest, undefined);
  if (state?.code) {
    return (
      <div className="border-b border-[#ECEEF4] py-4 last:border-0">
        <p className="font-medium">{name}</p>
        <CodeReveal state={state} />
      </div>
    );
  }
  return (
    <div className="border-b border-[#ECEEF4] py-4 last:border-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">{name}</p>
          <p dir="ltr" className="text-right text-sm text-[#5B6075]">{email}</p>
          <p className="text-xs text-[#5B6075]">طلب بتاريخ {date}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <form action={action} className="flex items-center gap-2">
            <input type="hidden" name="request_id" value={id} />
            <label className="sr-only" htmlFor={`days-${id}`}>مدة العقد</label>
            <select id={`days-${id}`} name="days" defaultValue="90" className={selectClass}>
              {PERIODS.map((p) => <option key={p.days} value={p.days}>{p.label}</option>)}
            </select>
            <button type="submit" disabled={pending} className={primaryBtn}>{pending ? '...' : 'موافقة + كود'}</button>
          </form>
          <form action={rejectRequest}>
            <input type="hidden" name="request_id" value={id} />
            <button type="submit" className={softBtn}>رفض</button>
          </form>
        </div>
      </div>
      <Feedback state={state} />
    </div>
  );
}

export function CompanyActions({ id, suspended }: { id: string; suspended: boolean }) {
  const [extendState, extend, extending] = useActionState<AdminState, FormData>(extendCompany, undefined);
  const [codeState, regen, regenerating] = useActionState<AdminState, FormData>(regenerateCode, undefined);
  return (
    <div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <form action={extend} className="flex items-center gap-2">
          <input type="hidden" name="company_id" value={id} />
          <label className="sr-only" htmlFor={`ext-${id}`}>مدة التمديد</label>
          <select id={`ext-${id}`} name="days" defaultValue="90" className={selectClass}>
            {PERIODS.map((p) => <option key={p.days} value={p.days}>{p.label}</option>)}
          </select>
          <button type="submit" disabled={extending} className="min-h-[44px] rounded-[10px] bg-[#EEF2FF] px-4 text-sm text-[#3730A3] hover:bg-[#E0E7FF]">تمديد</button>
        </form>
        <form action={setCompanySuspended}>
          <input type="hidden" name="company_id" value={id} />
          <input type="hidden" name="suspend" value={suspended ? '0' : '1'} />
          <button type="submit" className={suspended ? 'min-h-[44px] rounded-[10px] bg-[#DCFCE7] px-4 text-sm text-[#166534]' : 'min-h-[44px] rounded-[10px] bg-[#FEE2E2] px-4 text-sm text-[#991B1B]'}>
            {suspended ? 'تفعيل' : 'إيقاف'}
          </button>
        </form>
        <form action={regen}>
          <input type="hidden" name="company_id" value={id} />
          <button type="submit" disabled={regenerating} className={softBtn}>كود جديد</button>
        </form>
      </div>
      <Feedback state={extendState} />
      <Feedback state={codeState} />
      <CodeReveal state={codeState} />
    </div>
  );
}
