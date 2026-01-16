'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../auth/auth.context';

export default function LoginPage() {
  const { login, status } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [companySlug, setCompanySlug] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const nextPath = useMemo(() => {
    const next = searchParams.get('next');
    return next && next.startsWith('/') ? next : '/';
  }, [searchParams]);

  useEffect(() => {
    if (status !== 'authenticated') return;
    router.replace(nextPath);
  }, [nextPath, router, status]);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (submitting) return;

        setSubmitting(true);
        setError(null);

        try {
          await login({
            companySlug: companySlug.trim(),
            email: email.trim(),
            password,
          });
          router.replace(nextPath);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Login failed');
        } finally {
          setSubmitting(false);
        }
      }}
    >
      <div>
        <label>
          Company slug
          <input
            value={companySlug}
            onChange={(e) => setCompanySlug(e.target.value)}
            name="companySlug"
            autoComplete="organization"
          />
        </label>
      </div>

      <div>
        <label>
          Email
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            name="email"
            autoComplete="email"
          />
        </label>
      </div>

      <div>
        <label>
          Password
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            name="password"
            type="password"
            autoComplete="current-password"
          />
        </label>
      </div>

      {error ? <p>{error}</p> : null}

      <button type="submit" disabled={submitting || status === 'loading'}>
        {submitting ? 'Logging in…' : 'Login'}
      </button>
    </form>
  );
}
