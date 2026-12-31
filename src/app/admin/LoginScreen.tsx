'use client';

import { Lock } from 'lucide-react';
import { useRouter } from 'next/navigation';
import LoginForm from './LoginForm';

export default function LoginScreen() {
  const router = useRouter();
  return (
    <section className="admin-scope mx-auto max-w-sm py-12 sm:py-20">
      <div className="a-card p-6 sm:p-8">
        <span className="mb-4 flex size-10 items-center justify-center rounded-lg bg-[var(--a-text)] text-[var(--a-invert)]">
          <Lock size={18} aria-hidden="true" />
        </span>
        <h1 className="text-2xl font-bold tracking-tight">Sign in</h1>
        <p className="a-muted mb-6 mt-1 text-sm">Admin access to edit this site.</p>
        <LoginForm onSuccess={() => router.refresh()} />
      </div>
    </section>
  );
}
