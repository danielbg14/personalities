'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/play', label: 'Игра' },
  { href: '/profile', label: 'Профил' },
] as const;

const linkBase = 'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors';

/** Leaf component: the only part of the header that reads the pathname. */
export function ActiveNavLinks() {
  const pathname = usePathname();
  return (
    <>
      {LINKS.map((l) => {
        const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? 'page' : undefined}
            className={`${linkBase} ${active ? 'bg-teal/10 text-teal' : 'text-muted hover:text-ink'}`}
          >
            {l.label}
          </Link>
        );
      })}
    </>
  );
}

export function StaticNavLinks() {
  return (
    <>
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} className={`${linkBase} text-muted hover:text-ink`}>
          {l.label}
        </Link>
      ))}
    </>
  );
}
