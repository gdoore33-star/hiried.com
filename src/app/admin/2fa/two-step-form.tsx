'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';

const input = 'w-full rounded-xl border border-[#DDE0EA] bg-white px-4 py-3 text-center text-2xl tracking-[0.4em] focus:border-[#4F46E5] focus:outline-none';

type Setup = { factorId: string; qr?: string; secret?: string };

export function TwoStepForm() {
  const [setup, setSetup] = useState<Setup | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const { data, error: listError } = await supabase.auth.mfa.listFactors();
      if (listError || !data) return setError('تعذر التحميل. حدّث الصفحة.');
      const verified = data.totp.find((f) => f.status === 'verified');
      if (verified) return setSetup({ factorId: verified.id });
      // Clear half-finished setups, then start a new one with a QR code.
      for (const f of data.all.filter((f) => f.factor_type === 'totp' && f.status !== 'verified')) {
        await supabase.auth.mfa.unenroll({ factorId: f.id });
      }
      const { data: enrolled, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: 'totp', friendlyName: 'Hiried Admin', issuer: 'Hiried',
      });
      if (enrollError || !enrolled) return setError('تعذر تجهيز التحقق بخطوتين. حدّث الصفحة.');
      setSetup({ factorId: enrolled.id, qr: enrolled.totp.qr_code, secret: enrolled.totp.secret });
    })();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!setup) return;
    setBusy(true);
    setError('');
    const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({ factorId: setup.factorId, code: code.trim() });
    if (verifyError) {
      setBusy(false);
      setCode('');
      return setError('الرمز غير صحيح أو انتهى. جرّب الرمز الجديد.');
    }
    router.replace('/admin');
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl bg-[#F5F6FA] p-8 text-[#171A26]">
      <h1 className="text-center text-2xl font-bold">التحقق بخطوتين</h1>
      {!setup && !error && <p className="text-center text-[#5B6075]">جاري التجهيز...</p>}
      {setup?.qr && (
        <div className="space-y-3 text-center text-sm text-[#5B6075]">
          <p>أول مرة بس: افتح تطبيق <b>Google Authenticator</b> في جوالك، واضغط + وامسح هذا الرمز.</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={setup.qr} alt="رمز QR للتحقق بخطوتين" className="mx-auto h-48 w-48 rounded-xl bg-white p-2" />
          <p>أو اكتب هذا المفتاح في التطبيق:</p>
          <p dir="ltr" className="select-all break-all rounded-lg bg-white p-2 font-mono text-xs text-[#171A26]">{setup.secret}</p>
        </div>
      )}
      {setup && (
        <>
          <label className="block space-y-1.5">
            <span className="text-sm text-[#5B6075]">اكتب الرمز اللي في التطبيق (٦ أرقام)</span>
            <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              inputMode="numeric" autoComplete="one-time-code" dir="ltr" required className={input} autoFocus />
          </label>
          <button type="submit" disabled={busy || code.length !== 6} className="min-h-[48px] w-full rounded-xl bg-[#4F46E5] font-bold text-white hover:bg-[#4338CA] disabled:opacity-60">
            {busy ? 'جاري التحقق...' : 'تأكيد'}
          </button>
        </>
      )}
      {error && <p role="alert" className="text-center text-sm text-[#B91C1C]">{error}</p>}
    </form>
  );
}
