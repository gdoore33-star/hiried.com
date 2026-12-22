'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { useT } from '@/lib/i18n/client';

// ♡ / ♥ : save a job to the applicant's list (RLS: own rows only).
export function SavedJobButton({ jobId, initialSaved = false, className = '' }: { jobId: string; initialSaved?: boolean; className?: string }) {
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { t } = useT();

  async function toggle() {
    setBusy(true);
    const { data } = await supabase.auth.getUser();
    const uid = data.user?.id;
    if (!uid) {
      setBusy(false);
      router.push(`/login?next=/jobs/${jobId}`);
      return;
    }
    const { error } = saved
      ? await supabase.from('saved_jobs').delete().eq('user_id', uid).eq('job_id', jobId)
      : await supabase.from('saved_jobs').insert({ user_id: uid, job_id: jobId });
    if (!error || error.code === '23505') setSaved(!saved);
    setBusy(false);
  }

  return (
    <button type="button" onClick={toggle} disabled={busy} aria-pressed={saved}
      aria-label={saved ? t('save.remove') : t('save.add')} title={saved ? t('save.remove') : t('save.add')}
      className={`flex h-11 w-11 items-center justify-center rounded-full text-xl transition-colors disabled:opacity-60 ${saved ? 'bg-pink text-white' : 'bg-white/80 text-pink hover:bg-white'} ${className}`}>
      {saved ? '♥' : '♡'}
    </button>
  );
}
