import { redirect } from 'next/navigation';
import { getCurrentUser, homeFor } from '@/lib/auth';

// Rendered inside <Suspense>: sends a signed-in visitor to their own home.
export async function RedirectIfSignedIn() {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role));
  return null;
}
