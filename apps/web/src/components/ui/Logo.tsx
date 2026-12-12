import Link from 'next/link';

function FaceMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <rect x="3" y="3" width="26" height="26" rx="3" stroke="var(--teal)" strokeWidth="1.75" />
      <circle cx="16" cy="13.5" r="4.2" stroke="var(--ink)" strokeWidth="1.5" />
      <path
        d="M8.5 24.5c1.6-3.2 4.2-4.8 7.5-4.8s5.9 1.6 7.5 4.8"
        stroke="var(--amber)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Logo({ size = 'md', href = '/' }: { size?: 'sm' | 'md'; href?: string | null }) {
  const text = size === 'sm' ? 'text-xl' : 'text-2xl';
  const glyph = size === 'sm' ? 22 : 28;
  const inner = (
    <span className="inline-flex items-center gap-2.5">
      <FaceMark size={glyph} />
      <span className={`font-display font-semibold tracking-tight ${text}`}>
        Personalities
      </span>
    </span>
  );
  if (!href) return inner;
  return (
    <Link href={href} aria-label="Personalities – начало" className="rounded-sm">
      {inner}
    </Link>
  );
}