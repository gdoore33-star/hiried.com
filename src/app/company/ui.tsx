import type { ReactNode } from 'react';
import { SiteHeader } from '@/app/site-header';

export function CompanyShell({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-mist text-ink">
      <SiteHeader />
      <div className="mx-auto max-w-5xl px-6 pb-20 pt-4">{children}</div>
    </main>
  );
}

export const card = 'rounded-[28px] border border-line bg-paper p-6 sm:p-7';
