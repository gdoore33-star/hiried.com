'use client';
import Link from 'next/link';
import { HOME_FOR, useViewer } from '@/lib/use-viewer';
import { SiteMenu } from './site-menu';
import { useT } from '@/lib/i18n/client';

// The palm used behind the logo's H and, faint and blurred, in the hero.
export function PalmShape({ className = '', fill = 'currentColor' }: { className?: string; fill?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 220" className={className} fill={fill}>
      <path d="M98 80c6 40 4 90-8 140h14c10-50 10-100 2-140z" />
      <path d="M100 82c-20-30-55-40-90-30 30 2 58 14 82 38z" />
      <path d="M100 82c-30-6-60 4-80 30 26-14 52-20 78-14z" />
      <path d="M100 82c-10-34-34-58-66-66 26 14 44 36 58 70z" />
      <path d="M100 82c6-36 26-62 56-72-22 18-38 42-48 76z" />
      <path d="M100 82c24-24 58-30 92-18-32 0-60 10-84 28z" />
      <path d="M100 82c28 0 56 14 74 40-24-18-50-26-76-26z" />
      <path d="M100 82c4-30 0-56-14-76 18 18 26 44 24 76z" />
    </svg>
  );
}

export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 200 200">
      <rect width="200" height="200" rx="46" fill="#0B1C18" />
      <g transform="translate(0 -6)" fill="#7FD9B9" opacity="0.2">
        <path d="M98 80c6 40 4 90-8 140h14c10-50 10-100 2-140z" /><path d="M100 82c-20-30-55-40-90-30 30 2 58 14 82 38z" />
        <path d="M100 82c-30-6-60 4-80 30 26-14 52-20 78-14z" /><path d="M100 82c-10-34-34-58-66-66 26 14 44 36 58 70z" />
        <path d="M100 82c6-36 26-62 56-72-22 18-38 42-48 76z" /><path d="M100 82c24-24 58-30 92-18-32 0-60 10-84 28z" />
        <path d="M100 82c28 0 56 14 74 40-24-18-50-26-76-26z" /><path d="M100 82c4-30 0-56-14-76 18 18 26 44 24 76z" />
      </g>
      <path d="M58 52h22v38h40V52h22v96h-22v-38H80v38H58z" fill="#EAF2EE" />
      <circle cx="154" cy="146" r="8" fill="#C8A35A" />
    </svg>
  );
}

// Shared top bar for the public site: a deep green band. No admin link: the
// admin panel lives on its own address.
export function SiteHeader() {
  const { role } = useViewer();
  const { t } = useT();
  const home = role ? { href: HOME_FOR[role].href, label: t(HOME_FOR[role].key) } : { href: '/login', label: t('nav.signIn') };

  return (
    <header className="relative z-10 flex items-center justify-between gap-4 bg-violet px-6 py-4 text-white sm:px-16">
      <Link href="/" className="flex items-center gap-3 text-2xl font-bold tracking-tight text-white">
        <LogoMark size={40} />
        <span>Hiried</span>
      </Link>
      <nav className="flex items-center gap-3 text-base sm:gap-7">
        <Link href="/#jobs" className="hidden text-[#D5E8E0] hover:text-white sm:inline">{t('nav.jobs')}</Link>
        {!role && <Link href="/for-companies" className="hidden text-[#D5E8E0] hover:text-white sm:inline">{t('nav.forCompanies')}</Link>}
        <Link href={home.href} className="rounded-xl bg-[#FFFFFF] px-5 py-2.5 font-bold text-[#0E5C4A] hover:bg-[#F1E9DB]">
          {home.label}
        </Link>
        <SiteMenu />
      </nav>
    </header>
  );
}

// Kept for the pages that import it; the formal theme has no decorative shapes.
export function BoldShapes() {
  return null;
}
