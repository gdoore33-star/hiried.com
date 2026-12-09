'use client';
import { useRef, useState, useTransition } from 'react';
import { supabase } from '@/lib/supabase/client';

type Props = {
  bucket: 'avatars' | 'logos';
  current: string | null;
  label: string;
  save: (url: string) => Promise<{ error?: string } | void>;
  round?: boolean;
};

const MAX = 2 * 1024 * 1024;

// Uploads a picture to the user's own folder in Storage, then saves its URL.
export function PhotoUpload({ bucket, current, label, save, round = true }: Props) {
  const [url, setUrl] = useState(current);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  const pick = (file: File | undefined) => {
    setError(null);
    if (!file) return;
    if (!/^image\/(jpeg|png|webp|svg\+xml)$/.test(file.type)) return setError('الصورة لازم تكون JPG أو PNG أو WEBP.');
    if (file.size > MAX) return setError('حجم الصورة لازم يكون أقل من ٢ ميغا.');
    start(async () => {
      const { data: s } = await supabase.auth.getSession();
      const uid = s.session?.user.id;
      if (!uid) return setError('سجّل دخولك أول.');
      const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
      const path = `${uid}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from(bucket).upload(path, file, { upsert: true, contentType: file.type });
      if (upErr) return setError('تعذر رفع الصورة. حاول مرة أخرى.');
      const publicUrl = supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
      const res = await save(publicUrl);
      if (res && res.error) return setError(res.error);
      setUrl(publicUrl);
    });
  };

  return (
    <div className="flex items-center gap-4">
      <div className={`flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden bg-mist ${round ? 'rounded-full' : 'rounded-2xl'}`}>
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={label} className={`h-full w-full ${round ? 'object-cover' : 'object-contain p-1'}`} />
        ) : (
          <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
          </svg>
        )}
      </div>
      <div className="space-y-1">
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} aria-label={label} />
        <button type="button" onClick={() => input.current?.click()} disabled={pending}
          className="rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-medium text-ink hover:border-violet disabled:opacity-60">
          {pending ? 'جاري الرفع...' : url ? `غيّر ${label}` : `أضف ${label}`}
        </button>
        {error && <p role="alert" className="text-sm text-[#BE123C]">{error}</p>}
      </div>
    </div>
  );
}
