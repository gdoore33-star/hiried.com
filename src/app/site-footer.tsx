import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-line px-6 py-8 text-sm text-muted sm:px-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p>© Hiried · منصة توظيف سعودية</p>
        <nav className="flex flex-wrap gap-5">
          <Link href="/privacy" className="hover:text-ink">سياسة الخصوصية</Link>
          <Link href="/terms" className="hover:text-ink">الشروط والأحكام</Link>
          <a href="mailto:info@hiried.com" className="hover:text-ink">تواصل معنا</a>
        </nav>
      </div>
    </footer>
  );
}
