'use client';
import type { ReactNode } from 'react';
import { useT } from '@/lib/i18n/client';
import { SiteHeader, BoldShapes } from '@/app/site-header';

// Shared frame for the sign-in pages, in the bold & colorful theme.
// title and subtitle are dictionary keys.
export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const { t } = useT();
  return (
    <main className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-paper text-ink">
      <BoldShapes />
      <SiteHeader />

      <div className="relative z-10 flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-md space-y-6 rounded-[28px] border border-line bg-paper p-8 shadow-xl shadow-violet/10">
          <div className="space-y-2 text-center">
            <h1 className="text-3xl font-bold">{t(title)}</h1>
            {subtitle && <p className="text-sm text-muted">{t(subtitle)}</p>}
          </div>
          {children}
        </div>
      </div>
      <footer className="relative z-10 py-6 text-center text-xs text-muted">{t('auth.rights')}</footer>
    </main>
  );
}

export const inputClass =
  'w-full rounded-xl border border-line bg-mist px-4 py-3 text-ink placeholder:text-muted focus:border-violet focus:outline-none';

export const buttonClass =
  'w-full cursor-pointer rounded-full bg-violet py-3 font-bold text-white transition-colors hover:bg-violet-dark disabled:opacity-60';

export function Field({ label, children }: { label: string; children: ReactNode }) {
  const { t } = useT();
  return (
    <label className="block space-y-1.5">
      <span className="text-sm text-muted">{t(label)}</span>
      {children}
    </label>
  );
}

export function FormMessage({ error, message }: { error?: string; message?: string }) {
  if (error) return <p role="alert" className="text-center text-sm text-[#BE123C]">{error}</p>;
  if (message) return <p role="status" className="text-center text-sm text-[#047857]">{message}</p>;
  return null;
}
