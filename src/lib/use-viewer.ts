'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';

export type ViewerRole = 'applicant' | 'company' | 'admin';

// Who is looking at the page (null = visitor, not signed in).
export function useViewer(): { role: ViewerRole | null; ready: boolean } {
  const [role, setRole] = useState<ViewerRole | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    (async () => {
      const { data } = await supabase.auth.getSession();
      const uid = data.session?.user.id;
      if (uid) {
        const { data: p } = await supabase.from('profiles').select('role').eq('id', uid).maybeSingle();
        if (alive) setRole((p?.role as ViewerRole) ?? 'applicant');
      }
      if (alive) setReady(true);
    })();
    return () => { alive = false; };
  }, []);
  return { role, ready };
}

export const HOME_FOR: Record<ViewerRole, { href: string; label: string; key: string }> = {
  applicant: { href: '/account', label: 'حسابي', key: 'nav.account' },
  company: { href: '/company', label: 'لوحة الشركة', key: 'nav.companyPanel' },
  admin: { href: '/admin', label: 'لوحة الأدمن', key: 'nav.adminPanel' },
};
