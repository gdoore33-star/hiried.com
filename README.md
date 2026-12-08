# Hiried

منصة توظيف: Next.js (App Router, TypeScript, Tailwind) + Supabase + Vercel.

## التشغيل محلياً

```bash
npm install
npm run dev
```

ثم افتح http://localhost:3000

## المتغيرات المطلوبة

تُوضع في `.env.local` محلياً، وفي Vercel ← Settings ← Environment Variables (أسماء فقط، بدون قيم):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_SITE_URL` (اختياري: رابط الموقع المنشور، يُستخدم في روابط رسائل البريد)

لا يوضع مفتاح `service_role` أو أي مفتاح سري في الكود أو في GitHub أبداً.

## قاعدة البيانات

كل تعديل على القاعدة ملف في مجلد `sql/`، مرقّم بالترتيب (`001_...`، `002_...`)، ويُشغَّل من Supabase ← SQL Editor.

| الملف | ماذا يفعل |
|---|---|
| `sql/001_auth_signup.sql` | ينشئ ملف المستخدم تلقائياً عند التسجيل، وينشئ الشركة بحالة `pending`، وصلاحيات القراءة للمستخدم على بياناته فقط |

## تسجيل الدخول

- صفحة دخول واحدة `/login` لكل الأدوار، والتوجيه بعد الدخول حسب الدور.
- `/signup` لإنشاء حساب متقدم أو شركة. الشركة تبقى `pending` حتى يوافق الأدمن.
- `/forgot-password` و `/reset-password` لاستعادة كلمة المرور.
- الصفحات المحمية: `/admin` (أدمن فقط) و `/company` (شركة فقط). التحقق يتم في السيرفر (`src/lib/auth.ts`) وفي RLS.

## إضافة أدمن جديد

لا يمكن ترقية أي حساب لأدمن من الموقع. الطريقة الوحيدة: الشخص يسجّل حساباً عادياً ويؤكد بريده، ثم يُشغَّل في SQL Editor:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'admin@example.com');
```

## إعداد مطلوب في Supabase

Authentication ← URL Configuration:

- **Site URL**: رابط الموقع المنشور على Vercel
- **Redirect URLs**: أضف `https://<رابط-الموقع>/auth/confirm` و `http://localhost:3000/auth/confirm`
