/** Hero visual: overlapping portrait dossier, not a chat mock. */
export function LandingPreview() {
  const frames: Array<{
    name: string;
    rot: string;
    delay: string;
    src?: string;
    mystery?: boolean;
  }> = [
    {
      name: 'Айнщайн',
      rot: '-6deg',
      delay: '0s',
      src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Albert%20Einstein%20Head.jpg?width=320',
    },
    {
      name: 'Кюри',
      rot: '3deg',
      delay: '0.15s',
      src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Marie%20Curie%20(1903).jpg?width=320',
    },
    { name: '???', rot: '-2deg', delay: '0.3s', mystery: true },
  ];

  return (
    <div
      className="rise-in relative mx-auto w-full max-w-md lg:max-w-none"
      style={{ animationDelay: '0.18s' }}
      aria-hidden
    >
      <div className="relative aspect-[4/5] w-full">
        {frames.map((f, i) => (
          <div
            key={f.name}
            className="portrait-drift dossier absolute overflow-hidden"
            style={{
              width: '68%',
              top: `${8 + i * 10}%`,
              left: `${8 + i * 12}%`,
              zIndex: i + 1,
              ['--tilt' as string]: f.rot,
              animationDelay: f.delay,
              transform: `rotate(${f.rot})`,
            }}
          >
            <div className="aspect-[3/4] w-full bg-bg-2">
              {f.mystery || !f.src ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 bg-[linear-gradient(145deg,#1c2330,#0f5c63)] p-6 text-center text-[#f1f2f4]">
                  <p className="font-display text-5xl italic opacity-80">?</p>
                  <p className="text-[0.65rem] font-semibold uppercase tracking-[0.28em] opacity-70">Ти си</p>
                  <p className="font-mono text-lg tracking-[0.35em] opacity-50">••••••</p>
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={f.src}
                  alt=""
                  className="portrait-face reveal-wipe h-full w-full"
                  style={{ animationDelay: f.delay }}
                />
              )}
            </div>
            <div className="flex items-center justify-between border-t border-line px-3 py-2">
              <p className="font-display text-lg font-semibold tracking-tight text-ink">{f.name}</p>
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-muted">досие</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}