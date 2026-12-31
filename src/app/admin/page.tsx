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
      <section className="admin-scope mx-auto max-w-xl py-12">
        <h1 className="mb-2 text-2xl font-bold tracking-tight">Setup needed</h1>
        <p className="a-muted mb-4 text-sm">
          Sign-in is switched off until these environment variables are set, then the site is redeployed (or the dev
          server restarted). <code>.env.example</code> describes each one.
        </p>
        <ul className="a-card space-y-2 p-5 text-sm">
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
