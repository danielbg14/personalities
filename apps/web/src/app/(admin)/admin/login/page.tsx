'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { apiFetch, errorMessage, postJson } from '@/lib/client-api';

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        await apiFetch('/api/admin/auth/me');
        if (!cancelled) router.replace('/admin/personalities');
      } catch {
        // stay on login
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await postJson('/api/admin/auth/login', { username, password });
      router.replace('/admin/personalities');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-10">
      <header className="flex flex-col gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber">Админ</p>
        <h1 className="font-display text-4xl font-bold tracking-tight">Вход</h1>
        <p className="text-ink-soft">Отделен вход с ADMIN_USERNAME / ADMIN_PASSWORD от .env</p>
      </header>

      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Input
          label="Потребителско име"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          required
        />
        <Input
          label="Парола"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
        {error && (
          <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-2.5 text-sm text-danger" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" loading={busy}>
          Влез
        </Button>
      </form>
    </div>
  );
}
