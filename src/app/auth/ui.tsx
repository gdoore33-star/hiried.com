import Link from 'next/link';
import type { ReactNode } from 'react';

// Shared frame for the sign-in pages, in the same style as the old
// company login page.
export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <main className="min-h-screen bg-slate-950 text-white flex flex-col justify-between" dir="rtl">
      <header className="border-b border-slate-900 px-8 py-4 flex justify-between items-center">
        <Link href="/" className="text-xl font-bold text-blue-400">Hiried</Link>
        <Link href="/" className="text-sm text-slate-400 hover:text-white transition-colors">العودة للرئيسية</Link>
      </header>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-bold">{title}</h1>
            {subtitle && <p className="text-slate-400 text-sm">{subtitle}</p>}
          </div>
          {children}
        </div>
      </div>
      <footer className="py-6 text-center text-slate-600 text-xs">جميع الحقوق محفوظة ©️ 2026 - Hiried</footer>
    </main>
  );
}

export const inputClass =
  'w-full bg-slate-950 border border-slate-800 px-4 py-3 rounded-xl text-white focus:outline-none focus:border-blue-500';

export const buttonClass =
  'w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 rounded-xl font-medium transition-colors cursor-pointer';

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm text-slate-300">{label}</span>
      {children}
    </label>
  );
}

export function FormMessage({ error, message }: { error?: string; message?: string }) {
  if (error) return <p role="alert" className="text-red-400 text-sm text-center">{error}</p>;
  if (message) return <p role="status" className="text-emerald-400 text-sm text-center">{message}</p>;
  return null;
}
