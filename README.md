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
- `RESEND_API_KEY` (سري، لإرسال الإيميلات من hiried.com عبر Resend)
- `CRON_SECRET` (اختياري، يحمي رابط التذكيرات اليومية)
- `SUPABASE_SECRET_KEY` (سري، للسيرفر فقط: لوحة الأدمن ودخول الشركات بالكود). من Supabase ← Project Settings ← API Keys ← Secret key. في Vercel نوعه **Secret**، ولا يبدأ اسمه بـ `NEXT_PUBLIC_`.

لا يوضع مفتاح `service_role` أو أي مفتاح سري في الكود أو في GitHub أبداً.

## قاعدة البيانات

كل تعديل على القاعدة ملف في مجلد `sql/`، مرقّم بالترتيب (`001_...`، `002_...`)، ويُشغَّل من Supabase ← SQL Editor.

| الملف | ماذا يفعل |
|---|---|
| `sql/001_auth_signup.sql` | ينشئ ملف المستخدم تلقائياً عند التسجيل، وصلاحيات القراءة للمستخدم على بياناته فقط |
| `sql/002_company_codes.sql` | طلبات التعاقد، وأكواد دخول الشركات ومدة العقد، والتسجيل من الموقع للمتقدمين فقط |
| `sql/003_cv_and_applications.sql` | جدول السيرة الذاتية (كل متقدم يشوف ويعدّل سيرته فقط)، وصلاحيات التقديم على الوظائف بموافقة صريحة |
| `sql/005_contract_reminders.sql` | تذكّر أي تذكيرات نهاية عقد انرسلت (قبل ٧ أيام و٣ أيام)، عشان ما تتكرر |
| `sql/004_company_dashboard_and_photos.sql` | لوحة الشركة: نشر وتعديل وإغلاق وظائفها، ورؤية المتقدمين عليها وسيرهم وتغيير حالة الطلب. وصورة المتقدم وشعار الشركة (Storage) |

## تسجيل الدخول

- صفحة دخول واحدة `/login` لكل الأدوار، والتوجيه بعد الدخول حسب الدور.
- `/signup` لإنشاء حساب متقدم فقط.
- الشركات: `/company/request` (اسم الشركة + الإيميل) ← الأدمن يوافق ويحدد مدة العقد ← يطلع كود `HR-XXXX-XXXX` يُرسل للشركة ← الشركة تدخل من `/company/login` بالكود فقط. الكود يتوقف تلقائياً بعد انتهاء المدة، ويمكن تمديده أو إيقافه أو تغييره من لوحة الأدمن.
- المتقدم: `/account` فيها طلباته وحالتها، و`/account/cv/edit` لإكمال البيانات، و`/account/cv` لعرض السيرة وتحميلها PDF. التقديم على الوظائف يكون بالسيرة المحفوظة، بدون رقم هوية.
- لوحة الأدمن: `/admin` (دخول منفصل من `/admin/login`، وغير مربوطة بالموقع العام).
- `/forgot-password` و `/reset-password` لاستعادة كلمة المرور.
- الصفحات المحمية: `/admin` (أدمن فقط) و `/company` (شركة فقط، وبعقد ساري). التحقق يتم في السيرفر (`src/lib/auth.ts`) وفي RLS.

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

## الإيميلات

تنرسل من `no-reply@hiried.com` عبر Resend، والردود تروح `info@hiried.com` (Cloudflare Email Routing يحوّلها لإيميلات الإدارة):

- الشركة تطلب تعاقد ← رسالة لها "بيتم الرد خلال ١٠ دقائق"، وتنبيه للإدارة على info@hiried.com
- الأدمن يوافق ← كود الدخول ينرسل لإيميل الشركة (وكود جديد إذا تغيّر، وإيميل عند التمديد)
- قبل نهاية العقد بـ ٧ أيام و٣ أيام ← تذكير (مهمة يومية في `vercel.json`)
- المتقدم يقدّم ← رسالة "وصلنا طلبك"

## Video interviews (Daily)

- Env: `DAILY_API_KEY` (Vercel, Secret). Get it from dashboard.daily.co → Developers.
- Run `sql/006_interviews.sql` once.
- A company opens a job → "حدد مقابلة مرئية" next to an applicant → picks date/time (Saudi time) and length.
- The server creates a private Daily room (opens 15 min early, closes 1 hour after the end, nothing recorded),
  emails both sides now, and schedules a Resend reminder 30 minutes before.
- Both join from `/interview/<id>` (login required; each gets a personal token). Cancelling deletes the room and the scheduled reminders.

## Admin two-step verification

- Every admin must enter a 6-digit code from an authenticator app (Google Authenticator) after the password. The first time, `/admin/2fa` shows a QR code to scan.
- Lost phone? Remove the admin's factor in Supabase → SQL Editor, then they scan a new QR at next login:
  `delete from auth.mfa_factors where user_id = (select id from auth.users where email = 'ADMIN_EMAIL');`

## Hiried plan features (sql/008)

- **Hiried Track:** applications.stage (received → seen → reviewing → shortlisted → interview_scheduled → accepted / rejected). Opening an applicant marks it "seen". Every change except "seen" emails the applicant, with an optional ready-made or custom message (Hiried Feedback). Daily cron reminds companies about applications with no reply for 3+ days.
- **Job ads:** salary range, benefits, skills, years of experience, standard interview questions, optional practical task (Hiried Challenge).
- **Hiried Match** (`src/lib/match.ts`): score + reasons from skills, education, experience, city, field. Guidance only, never filters anyone out. Used for sorting/comparing applicants and "jobs for you".
- **Applicants:** saved jobs, suggested jobs, projects, expected salary, preferred job type, public job pages `/jobs/<id>`, account deletion `/account/delete`.
- **Companies:** profile + public page `/companies/<id>`, verification request (CR number) → admin verifies → ✓ badge; interview evaluation form; candidate comparison.
- **Reports:** signed-in users report jobs; admin closes the job or dismisses.
- **Legal:** `/privacy`, `/terms`, terms checkbox on sign-up. Drafts: have a lawyer review them.
- **Security:** companies table readable by users only through safe columns (no code hash, email, contract dates, CR number).
