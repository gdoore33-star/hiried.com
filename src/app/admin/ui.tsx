import type { ReactNode } from 'react';

// The admin panel has its own look (dark sidebar), separate from the site.
export function AdminShell({ children, who }: { children: ReactNode; who?: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-wrap bg-[#F5F6FA] text-[#171A26]">
      <aside className="flex w-full flex-col gap-1 bg-[#171A26] p-5 text-[#E6E8F0] md:min-h-screen md:w-[248px]">
        <div className="px-3 pb-5 text-2xl font-bold">
          Hiried <span className="text-sm font-medium text-[#A5B4FC]">أدمن</span>
        </div>
        <nav className="flex flex-wrap gap-1 md:flex-col">
          <a href="#summary" className="rounded-[10px] px-3.5 py-3 text-[#C7CBDA] hover:bg-[#2A2F45] hover:text-white">ملخص اليوم</a>
          <a href="#requests" className="rounded-[10px] px-3.5 py-3 text-[#C7CBDA] hover:bg-[#2A2F45] hover:text-white">طلبات التعاقد</a>
          <a href="#companies" className="rounded-[10px] px-3.5 py-3 text-[#C7CBDA] hover:bg-[#2A2F45] hover:text-white">الشركات والأكواد</a>
          <a href="#reports" className="rounded-[10px] px-3.5 py-3 text-[#C7CBDA] hover:bg-[#2A2F45] hover:text-white">البلاغات</a>
          <a href="#verify" className="rounded-[10px] px-3.5 py-3 text-[#C7CBDA] hover:bg-[#2A2F45] hover:text-white">التوثيق</a>
        </nav>
        {who && <div className="mt-auto border-t border-[#2A2F45] px-3 pt-4 text-sm text-[#A3A8BC]">{who}</div>}
      </aside>
      <main className="min-w-0 flex-[999_1_560px] p-6 md:p-10">{children}</main>
    </div>
  );
}
