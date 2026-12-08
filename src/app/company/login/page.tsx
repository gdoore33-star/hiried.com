import { redirect } from 'next/navigation';

// The old code-based company login was removed. Companies sign in with
// their own email and password on the shared login page.
export default function CompanyLogin() {
  redirect('/login');
}
