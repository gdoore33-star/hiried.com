import type { Metadata } from "next";
import { Noto_Kufi_Arabic } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { LocaleRoot } from "@/lib/i18n/root";

const readex = Noto_Kufi_Arabic({
  variable: "--font-kufi",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: "Hiried — وظيفتك الجاية تبدأ من هنا",
  description: "منصة توظيف بمقابلات فيديو مباشرة",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className={`${readex.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* Apply the saved dark-mode choice before the page paints. */}
        <script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('hiried-theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}try{var m=document.cookie.match(/(?:^|; )hiried-lang=([a-z]+)/);if(m){var l=m[1];document.documentElement.lang=l;document.documentElement.dir=(l==='ar'||l==='ur')?'rtl':'ltr'}}catch(e){}" }} />
      </head>
      <body className="min-h-full flex flex-col font-sans"><Suspense fallback={null}><LocaleRoot>{children}</LocaleRoot></Suspense></body>
    </html>
  );
}
