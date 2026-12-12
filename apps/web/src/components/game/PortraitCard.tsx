'use client';

import { PortraitImage } from './PortraitImage';

export function PortraitCard({
  name,
  imageUrl,
  label,
  hidden = false,
  nameLength,
  focusX,
  focusY,
  zoom,
}: {
  name?: string | null;
  imageUrl?: string | null;
  label: string;
  hidden?: boolean;
  nameLength?: number | null;
  focusX?: number | null;
  focusY?: number | null;
  zoom?: number | null;
}) {
  const slots =
    typeof nameLength === 'number' && nameLength > 0
      ? Array.from({ length: Math.min(nameLength, 24) }, () => '_')
      : ['_', '_', '_', '_', '_'];

  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-line bg-bg-2 sm:h-24 sm:w-24">
        {!hidden && imageUrl ? (
          <PortraitImage
            src={imageUrl}
            alt={name ?? label}
            className="portrait-face--square"
            focusX={focusX}
            focusY={focusY}
            zoom={zoom}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-teal/15 to-bg-2 text-xs font-semibold uppercase tracking-wider text-muted">
            {hidden ? '?' : '·'}
          </div>
        )}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">{label}</p>
        {hidden ? (
          <p className="font-mono text-lg tracking-[0.2em] text-ink-soft">{slots.join(' ')}</p>
        ) : (
          <p className="truncate font-display text-2xl font-semibold leading-tight text-copper sm:text-3xl">
            {name ?? '• • • • •'}
          </p>
        )}
      </div>
    </div>
  );
}