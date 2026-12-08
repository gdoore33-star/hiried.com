import { logout } from '@/app/auth/actions';

export function SignOutButton() {
  return (
    <form action={logout}>
      <button type="submit" className="text-sm text-slate-400 hover:text-white transition-colors cursor-pointer">
        تسجيل الخروج
      </button>
    </form>
  );
}
