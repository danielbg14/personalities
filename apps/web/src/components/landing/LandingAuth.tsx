import Link from 'next/link';
import { connection } from 'next/server';
import { GuestButton } from '@/components/landing/GuestButton';
import { buttonClasses } from '@/components/ui/Button';
import { getCurrentUser, toPublicUser } from '@/lib/auth';
import { initials } from '@/lib/format';

async function loadUser() {
  await connection();
  const raw = await getCurrentUser();
  return raw ? toPublicUser(raw) : null;
}

export function LandingHeaderFallback() {
  return (
    <div className="flex items-center gap-2">
      <Link href="/login" className="text-sm font-medium text-muted transition-colors hover:text-ink">
        Вход
      </Link>
      <Link href="/register" className={buttonClasses('secondary', 'sm')}>
        Регистрация
      </Link>
    </div>
  );
}

export async function LandingHeaderAuth() {
  const user = await loadUser();
  if (!user) return <LandingHeaderFallback />;

  return (
    <div className="flex items-center gap-3">
      <Link
        href="/profile"
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 transition-colors hover:bg-surface"
      >
        <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-teal to-teal-deep text-xs font-bold text-[#04201c]">
          {initials(user.username)}
        </span>
        <span className="hidden max-w-[9rem] truncate text-sm font-medium sm:inline">{user.username}</span>
      </Link>
      <Link href="/play" className={buttonClasses('primary', 'sm')}>
        Играй
      </Link>
    </div>
  );
}

export function LandingCtasFallback() {
  return <div className="h-14 w-52 animate-pulse rounded-xl bg-surface" aria-hidden />;
}

export async function LandingCtas() {
  const user = await loadUser();

  if (user) {
    return (
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <Link href="/play" className={buttonClasses('primary', 'lg', 'w-full sm:w-auto')}>
          Продължи към играта
        </Link>
        <Link href="/profile" className="text-sm text-muted transition-colors hover:text-ink">
          Здравей, {user.username}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
      <GuestButton />
      <Link href="/login" className="text-sm font-medium text-muted transition-colors hover:text-ink">
        Вече имаш профил? Влез →
      </Link>
    </div>
  );
}
