'use client';

export function PortraitCard({
  name,
  imageUrl,
  label,
  hidden = false,
  nameLength,
}: {
  name?: string | null;
  imageUrl?: string | null;
  label: string;
  hidden?: boolean;
  nameLength?: number | null;
}) {
  const slots =
    typeof nameLength === 'number' && nameLength > 0
      ? Array.from({ length: Math.min(nameLength, 24) }, () => '_')
      : ['_', '_', '_', '_', '_'];

  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-line bg-bg-3 sm:h-20 sm:w-20">
        {!hidden && imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt={name ?? label} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-copper/30 to-bg-3 text-xs font-semibold uppercase tracking-wider text-muted">
            {hidden ? '?' : '·'}
          </div>
        )}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">{label}</p>
        {hidden ? (
          <p className="font-mono text-lg tracking-[0.2em] text-ink-soft">{slots.join(' ')}</p>
        ) : (
          <p className="truncate font-display text-2xl font-extrabold leading-tight text-copper sm:text-3xl">
            {name ?? '• • • • •'}
          </p>
        )}
      </div>
    </div>
  );
}