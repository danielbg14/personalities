'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { errorMessage, postJson } from '@/lib/client-api';

export function RegisterForm() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await postJson('/api/auth/register', { username, email, password });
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
        <h1 className="font-display text-3xl font-bold">Създай профил</h1>
        <p className="mt-1.5 text-muted">Запази статистиката и историята на игрите си.</p>
      </div>

      <Input
        label="Потребителско име"
        name="username"
        autoComplete="username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        hint="3–20 символа: букви, цифри, _ . -"
        required
        autoFocus
      />
      <Input
        label="Имейл"
        name="email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <Input
        label="Парола"
        name="password"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        hint="Поне 8 символа"
        required
        minLength={8}
      />

      {error && (
        <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-2.5 text-sm text-danger" role="alert">
          {error}
        </p>
      )}

      <Button type="submit" size="lg" loading={loading}>
        Регистрация
      </Button>

      <p className="text-center text-sm text-muted">
        Вече имаш профил?{' '}
        <Link href="/login" className="font-semibold text-teal hover:underline">
          Вход
        </Link>
      </p>
    </form>
  );
}
