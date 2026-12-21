'use client';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';

const CONTACT_EMAIL = 'info@hiried.com';

// ☰ menu: about pages, dark mode, contact, "صُنع في السعودية".
export function SiteMenu() {
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  function toggleDark() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem('hiried-theme', next ? 'dark' : 'light'); } catch {}
  }

  const item = 'block rounded-2xl px-4 py-3 text-lg hover:bg-mist';

  return (
    <>
      <button type="button" onClick={() => { setDark(document.documentElement.classList.contains('dark')); setOpen(true); }} aria-label="القائمة" aria-expanded={open}
        className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-paper text-2xl text-ink hover:border-violet">
        ☰
      </button>
      {open && createPortal(
        <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label="القائمة">
          <button type="button" aria-label="إغلاق القائمة" onClick={() => setOpen(false)} className="absolute inset-0 bg-ink/50" />
          <nav className="absolute left-0 top-0 flex h-full w-[86%] max-w-sm flex-col overflow-y-auto bg-paper p-6 text-ink shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <span className="text-2xl font-bold">Hiried<span className="text-violet">.</span></span>
              <button type="button" onClick={() => setOpen(false)} aria-label="إغلاق" className="flex h-11 w-11 items-center justify-center rounded-full bg-mist text-xl">✕</button>
            </div>
            <div className="space-y-1" onClick={() => setOpen(false)}>
              <Link href="/" className={item}>الرئيسية</Link>
              <Link href="/#jobs" className={item}>الوظائف</Link>
              <Link href="/about" className={item}>عن Hiried</Link>
              <Link href="/for-companies" className={item}>للشركات</Link>
              <Link href="/privacy" className={item}>سياسة الخصوصية</Link>
              <Link href="/terms" className={item}>الشروط والأحكام</Link>
            </div>

            <div className="mt-6 space-y-3 border-t border-line pt-6">
              <button type="button" onClick={toggleDark} role="switch" aria-checked={dark}
                className="flex w-full items-center justify-between rounded-2xl bg-mist px-4 py-3 text-lg">
                <span>{dark ? '🌙 الوضع الداكن' : '☀️ الوضع الفاتح'}</span>
                <span className={`flex h-7 w-12 items-center rounded-full p-1 transition-colors ${dark ? 'justify-start bg-violet' : 'justify-end bg-line'}`}>
                  <span className="h-5 w-5 rounded-full bg-white" />
                </span>
              </button>
            </div>

            <div className="mt-6 space-y-2 border-t border-line pt-6">
              <p className="text-sm text-muted">تواصل معنا</p>
              <a href={`mailto:${CONTACT_EMAIL}`} className="block text-lg text-violet" dir="ltr">{CONTACT_EMAIL}</a>
            </div>

            <p className="mt-auto pt-8 text-center text-muted">صُنع في السعودية 🇸🇦</p>
          </nav>
        </div>,
        document.body,
      )}
    </>
  );
}
