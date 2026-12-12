'use client';

/** Face crop with editable focus + zoom (overflow clipped by parent). */
export function PortraitImage({
  src,
  alt,
  className = '',
  focusX = 50,
  focusY = 18,
  zoom = 1,
  onLoadError,
}: {
  src: string;
  alt: string;
  className?: string;
  focusX?: number | null;
  focusY?: number | null;
  zoom?: number | null;
  onLoadError?: () => void;
}) {
  const x = typeof focusX === 'number' && Number.isFinite(focusX) ? focusX : 50;
  const y = typeof focusY === 'number' && Number.isFinite(focusY) ? focusY : 18;
  const z = typeof zoom === 'number' && Number.isFinite(zoom) && zoom > 0 ? Math.min(Math.max(zoom, 1), 3) : 1;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={`portrait-face h-full w-full ${className}`.trim()}
      style={{
        objectFit: 'cover',
        objectPosition: `${x}% ${y}%`,
        transform: `scale(${z})`,
        transformOrigin: `${x}% ${y}%`,
        willChange: 'transform, object-position',
      }}
      onError={(e) => {
        const el = e.currentTarget;
        el.style.objectFit = 'contain';
        el.style.transform = 'none';
        el.style.background = 'var(--bg-2)';
        onLoadError?.();
      }}
    />
  );
}
