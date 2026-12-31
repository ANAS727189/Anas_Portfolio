import type { Metadata } from 'next';
import { isSignedIn } from '@/lib/admin/auth';
import { getAdminConfig } from '@/lib/admin/config';
import AdminApp from './AdminApp';
import LoginScreen from './LoginScreen';

export const metadata: Metadata = {
  title: 'Admin | Anas Khan',
  robots: { index: false, follow: false },
};
export const dynamic = 'force-dynamic';

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ section?: string }> }) {
  const result = getAdminConfig();

  if (!('config' in result)) {
    return (
      <section className="mx-auto max-w-xl py-10">
        <p className="font-semibold text-blue-500 dark:text-blue-400">Admin</p>
        <h1 className="mb-4 text-3xl font-bold">Setup needed</h1>
        <p className="mb-4 text-gray-600 dark:text-gray-400">
          Sign-in is switched off until these environment variables are set, then the site is redeployed (or the dev
          server restarted). <code>.env.example</code> describes each one.
        </p>
        <ul className="space-y-2 rounded-2xl border border-gray-200 p-5 text-sm dark:border-gray-800">
          {result.problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      </section>
    );
  }

  if (!(await isSignedIn())) return <LoginScreen />;

  const { section } = await searchParams;
  return <AdminApp initialSection={section} local={result.config.storage.kind === 'local'} />;
}
