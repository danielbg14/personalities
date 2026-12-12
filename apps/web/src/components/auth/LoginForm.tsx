'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { errorMessage, postJson } from '@/lib/client-api';

export function LoginForm() {
  const router = useRouter();
  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await postJson('/api/auth/login', { emailOrUsername, password });
      router.push('/play');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-3xl font-bold">Добре дошъл отново</h1>
        <p className="mt-1.5 text-muted">Влез, за да следиш победите си.</p>
      </div>

      <Input
        label="Имейл или потребителско име"
        name="emailOrUsername"
        autoComplete="username"
        value={emailOrUsername}
        onChange={(e) => setEmailOrUsername(e.target.value)}
        required
        autoFocus
      />
      <Input
        label="Парола"
        name="password"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />

      {error && (
        <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-2.5 text-sm text-danger" role="alert">
          {error}
        </p>
      )}

      <Button type="submit" size="lg" loading={loading}>
        Вход
      </Button>

      <p className="text-center text-sm text-muted">
        Нямаш профил?{' '}
        <Link href="/register" className="font-semibold text-teal hover:underline">
          Регистрация
        </Link>
      </p>
    </form>
  );
}
