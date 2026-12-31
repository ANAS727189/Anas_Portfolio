'use client';

import { useRouter } from 'next/navigation';
import LoginForm from './LoginForm';

export default function LoginScreen() {
  const router = useRouter();
  return (
    <section className="mx-auto max-w-sm py-16">
      <p className="font-semibold text-blue-500 dark:text-blue-400">Admin</p>
      <h1 className="mb-6 text-3xl font-bold">Sign in</h1>
      <LoginForm onSuccess={() => router.refresh()} />
    </section>
  );
}
