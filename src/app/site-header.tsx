'use client';
import Link from 'next/link';
import { HOME_FOR, useViewer } from '@/lib/use-viewer';
import { SiteMenu } from './site-menu';

// Shared top bar for the public site. No admin link: the admin panel
// lives on its own address.
export function SiteHeader() {
  const { role } = useViewer();
  const home = role ? HOME_FOR[role] : { href: '/login', label: 'تسجيل الدخول' };

  return (
    <header className="relative z-10 flex items-center justify-between px-6 py-6 sm:px-16">
      <Link href="/" className="text-3xl font-bold tracking-tight text-ink">
        Hiried<span className="text-violet">.</span>
      </Link>
      <nav className="flex items-center gap-4 text-base sm:gap-8">
        <Link href="/#jobs" className="hidden text-ink hover:text-violet sm:inline">الوظائف</Link>
        {!role && <Link href="/company/request" className="hidden text-ink hover:text-violet sm:inline">للشركات</Link>}
        <Link href={home.href} className="rounded-full bg-ink px-6 py-3 font-bold text-sky hover:bg-[#2A2550]">
          {home.label}
        </Link>
        <SiteMenu />
      </nav>
    </header>
  );
}

// Decorative shapes behind the page content.
export function BoldShapes() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -left-24 -top-28 h-48 w-48 rounded-full bg-lilac md:-left-32 md:-top-36 md:h-[420px] md:w-[420px]" />
      <div className="absolute left-28 top-[300px] hidden h-44 w-44 rotate-[18deg] rounded-[40px] bg-sky md:block" />
      <div className="absolute left-[380px] top-28 hidden h-24 w-24 rounded-full border-[10px] border-pink lg:block" />
    </div>
  );
}
