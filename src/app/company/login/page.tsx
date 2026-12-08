'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function CompanyLogin() {
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);
  const router = useRouter();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (code === 'LIAN-2026' || code === 'ABDO-2026') {
      alert('تم تسجيل دخول الشركة بنجاح!');
    } else {
      setError(true);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white flex flex-col justify-between" dir="rtl">
      <header className="border-b border-slate-900 px-8 py-4 flex justify-between items-center">
        <span className="text-xl font-bold text-blue-400">Hiried - الشركات</span>
        <Link href="/" className="text-sm text-slate-400 hover:text-white transition-colors">العودة للرئيسية</Link>
      </header>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-2xl space-y-6 text-center">
          <h1 className="text-2xl font-bold">بوابة دخول الشركات</h1>
          <p className="text-slate-400 text-sm">أدخل الكود السري الخاص بمنشأتك للوصول</p>
          
          <form onSubmit={handleLogin} className="space-y-4">
            <input 
              type="password"
              placeholder="أدخل الكود (مثال: LIAN-2026)"
              value={code}
              onChange={(e) => { setCode(e.target.value); setError(false); }}
              className="w-full bg-slate-950 border border-slate-800 px-4 py-3 rounded-xl text-white text-center focus:outline-none focus:border-blue-500"
            />
            {error && <p className="text-red-400 text-xs">رمز الدخول غير صحيح، يرجى التحقق من الكود.</p>}
            <button type="submit" className="w-full py-3 bg-blue-600 hover:bg-blue-500 rounded-xl font-medium transition-colors">
              تسجيل الدخول
            </button>
          </form>
        </div>
      </div>
      <footer className="py-6 text-center text-slate-600 text-xs">جميع الحقوق محفوظة ©️ 2026 - Hiried</footer>
    </main>
  );
}