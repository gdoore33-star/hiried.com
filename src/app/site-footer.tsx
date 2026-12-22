'use client';
import Link from 'next/link';
import { useT } from '@/lib/i18n/client';

export function SiteFooter() {
  const { t } = useT();
  return (
    <footer className="relative z-10 border-t border-line px-6 py-8 text-sm text-muted sm:px-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p>© Hiried · {t('footer.tagline')}</p>
        <nav className="flex flex-wrap gap-5">
          <Link href="/privacy" className="hover:text-ink">{t('menu.privacy')}</Link>
          <Link href="/terms" className="hover:text-ink">{t('menu.terms')}</Link>
          <a href="mailto:info@hiried.com" className="hover:text-ink">{t('menu.contact')}</a>
        </nav>
      </div>
    </footer>
  );
}
