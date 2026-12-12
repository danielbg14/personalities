'use client';

import Link from 'next/link';
import { Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { clearClientAuthState, postJson } from '@/lib/client-api';
import { initials } from '@/lib/format';
import { ActiveNavLinks, StaticNavLinks } from './NavLinks';

/** Navigation header for authenticated pages. Loads the session client-side. */
export function AppHeader() {
  const router = useRouter();
  const { user, loading, setUser } = useCurrentUser();
  const [leaving, setLeaving] = useState(false);

  async function logout() {
    setLeaving(true);
    try {
      await postJson('/api/auth/logout');
    } finally {
      clearClientAuthState();
      setUser(null);
      router.push('/');
      router.refresh();
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3 sm:gap-6">
          <Logo size="sm" />
          <nav className="hidden items-center gap-1 sm:flex" aria-label="Основна навигация">
            <Suspense fallback={<StaticNavLinks />}>
              <ActiveNavLinks />
            </Suspense>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {loading ? (
            <span aria-hidden className="h-9 w-28 animate-pulse rounded-xl bg-surface" />
          ) : user ? (
            <>
              <Link
                href="/profile"
                className="flex items-center gap-2 rounded-xl py-1 pl-1 pr-3 transition-colors hover:bg-surface"
              >
                <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-teal to-teal-deep text-xs font-bold text-[var(--on-accent)]">
                  {initials(user.username)}
                </span>
                <span className="hidden max-w-[9rem] truncate text-sm font-medium sm:block">{user.username}</span>
                {user.isGuest && (
                  <span className="hidden sm:inline">
                    <Badge tone="amber">Гост</Badge>
                  </span>
                )}
              </Link>
              <Button variant="ghost" size="sm" onClick={logout} loading={leaving} className="px-2 sm:px-3.5">
                Изход
              </Button>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonClasses('ghost', 'sm')}>
                Вход
              </Link>
              <Link href="/register" className={buttonClasses('secondary', 'sm')}>
                Регистрация
              </Link>
            </>
          )}
        </div>
      </div>

      {/* mobile nav */}
      <nav className="flex items-center justify-center gap-1 border-t border-line px-4 py-1.5 sm:hidden" aria-label="Основна навигация">
        <Suspense fallback={<StaticNavLinks />}>
          <ActiveNavLinks />
        </Suspense>
      </nav>
    </header>
  );
}
