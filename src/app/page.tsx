'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export default function Home() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('jobs')
      .select('id, title, description, companies(name)')
      .eq('is_open', true)
      .then(({ data }) => {
        setJobs(data ?? []);
        setLoading(false);
      });
  }, []);

  const [selectedJob, setSelectedJob] = useState<any>(null);
  const [formData, setFormData] = useState({ email: '', phone: '', nationalId: '', nationality: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert(`شكراً لكِ! تم تقديم طلبك بنجاح على وظيفة: ${selectedJob?.title}`);
    setSelectedJob(null);
    setFormData({ email: '', phone: '', nationalId: '', nationality: '' });
  };

  const inputClass = "w-full border border-slate-300 px-4 py-2.5 rounded-xl focus:outline-none focus:border-blue-600 text-slate-900";

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900" dir="rtl">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 px-8 py-4 shadow-sm">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="text-2xl font-black bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Hiried</div>
          <nav className="flex gap-2 bg-slate-100 p-1.5 rounded-xl border border-slate-200 text-sm font-medium">
            <Link href="/admin" className="px-4 py-1.5 text-slate-600 hover:text-slate-900 rounded-lg transition-colors">أدمن</Link>
            <Link href="/company/login" className="px-4 py-1.5 text-slate-600 hover:text-slate-900 rounded-lg transition-colors">شركة</Link>
            <Link href="/" className="px-4 py-1.5 bg-white text-slate-900 shadow-sm rounded-lg">تقديم على وظيفة</Link>
          </nav>
        </div>
      </header>

      <div className="max-w-3xl mx-auto p-8 space-y-8">
        <div className="bg-white border border-slate-200 p-8 rounded-2xl shadow-sm space-y-4 text-center">
          <h1 className="text-4xl font-extrabold text-slate-900">
            مرحباً بك في منصة <span className="text-blue-600">Hiried</span>
          </h1>
          <p className="text-slate-600 text-base max-w-xl mx-auto leading-relaxed">
            النظام المتكامل لإدارة التوظيف وربط الشركات المتميزة بالكوادر والكفاءات البشرية. تصفح الفرص المتاحة وقدم بسهولة تامة.
          </p>
        </div>

        <div className="space-y-6">
          <h2 className="text-xl font-bold text-slate-800 px-2">الوظائف المتاحة حالياً</h2>
          {loading && <p className="text-slate-500 px-2">جاري التحميل...</p>}
          {!loading && jobs.length === 0 && (
            <p className="text-slate-500 px-2">لا توجد وظائف متاحة حالياً.</p>
          )}
          {jobs.map((job) => (
            <div key={job.id} className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-bold text-slate-800">{job.title}</h3>
                  <p className="text-sm text-blue-600 font-medium mt-1">{job.companies?.name}</p>
                </div>
                <button
                  onClick={() => setSelectedJob(job)}
                  className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-xl transition-colors shadow-md cursor-pointer"
                >
                  تقديم الآن
                </button>
              </div>
              <p className="text-slate-500 text-sm border-t border-slate-100 pt-3">{job.description}</p>
            </div>
          ))}
        </div>
      </div>

      {selectedJob && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white max-w-lg w-full p-8 rounded-2xl shadow-2xl space-y-6">
            <div className="flex justify-between items-center border-b pb-4">
              <h3 className="text-xl font-bold text-slate-800">التقديم على: {selectedJob?.title}</h3>
              <button onClick={() => setSelectedJob(null)} className="text-slate-400 hover:text-slate-600 text-xl font-bold">✕</button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">البريد الإلكتروني</label>
                <input type="email" required placeholder="name@example.com" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">رقم الجوال</label>
                <input type="tel" required placeholder="05xxxxxxxx" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">الهوية الوطنية / الإقامة</label>
                <input type="text" required placeholder="أدخل رقم الهوية" value={formData.nationalId} onChange={(e) => setFormData({...formData, nationalId: e.target.value})} className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">الجنسية</label>
                <input type="text" required placeholder="أدخل جنسيتك" value={formData.nationality} onChange={(e) => setFormData({...formData, nationality: e.target.value})} className={inputClass} />
              </div>
              <div className="flex gap-3 pt-4">
                <button type="submit" className="flex-1 py-3 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-xl transition-colors shadow-lg cursor-pointer">تأكيد وإرسال الطلب</button>
                <button type="button" onClick={() => setSelectedJob(null)} className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-xl transition-colors cursor-pointer">إلغاء</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
