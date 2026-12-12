import Link from 'next/link';

function TagGlyph({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <path
        d="M4 6.5A2.5 2.5 0 0 1 6.5 4h8.6a2.5 2.5 0 0 1 1.77.73l10.4 10.4a2.5 2.5 0 0 1 0 3.54l-8.6 8.6a2.5 2.5 0 0 1-3.54 0L4.73 16.87A2.5 2.5 0 0 1 4 15.1V6.5Z"
        stroke="var(--sage)"
        strokeWidth="2"
        strokeLinejoin="round"
        fill="rgb(125 155 118 / 0.18)"
      />
      <circle cx="11" cy="11" r="2.2" fill="var(--copper)" />
    </svg>
  );
}

export function Logo({ size = 'md', href = '/' }: { size?: 'sm' | 'md'; href?: string | null }) {
  const text = size === 'sm' ? 'text-xl' : 'text-2xl';
  const glyph = size === 'sm' ? 22 : 28;
  const inner = (
    <span className="inline-flex items-center gap-2">
      <TagGlyph size={glyph} />
      <span className={`font-display font-extrabold tracking-tight ${text}`}>
        Persona<span className="text-sage">lities</span>
      </span>
    </span>
  );
  if (!href) return inner;
  return (
    <Link href={href} aria-label="Personalities – начало" className="rounded-lg">
      {inner}
    </Link>
  );
}
