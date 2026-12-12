/** Right-side mock of the live game board — shows the product at a glance. */
export function LandingPreview() {
  return (
    <div
      className="rise-in relative w-full overflow-hidden rounded-[1.35rem] border border-line-strong bg-[#071018]/shadow-[0_30px_80px_-40px_rgb(0_0_0/0.85),inset_0_1px_0_rgb(255_255_255/0.06)]"
      style={{ animationDelay: '0.22s' }}
      aria-hidden
    >
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-teal" />
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">Жива партия</span>
        </div>
        <span className="font-mono text-sm tabular-nums text-amber">00:42</span>
      </div>

      <div className="grid grid-cols-2 gap-3 border-b border-line px-4 py-4">
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-muted">Опонентът е</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-amber sm:text-3xl">жираф</p>
        </div>
        <div className="text-right">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-muted">Ти си</p>
          <p className="mt-1 font-mono text-2xl font-bold tracking-[0.35em] text-ink/30 sm:text-3xl">????</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 px-4 py-4">
        <div className="msg-in self-start max-w-[88%]" style={{ animationDelay: '0.45s' }}>
          <p className="mb-1 text-[0.65rem] text-muted">Ти питаш</p>
          <p className="rounded-2xl rounded-bl-md border border-teal/35 bg-teal/10 px-3.5 py-2.5 text-sm text-ink">
            Живо същество ли съм?
          </p>
        </div>
        <div className="msg-in self-end max-w-[88%] text-right" style={{ animationDelay: '0.75s' }}>
          <p className="mb-1 text-[0.65rem] text-muted">Опонентът отговаря</p>
          <p className="rounded-2xl rounded-br-md border border-line bg-surface-2 px-3.5 py-2.5 text-sm text-ink-soft">
            Да — и си висок.
          </p>
        </div>
        <div className="msg-in self-start max-w-[88%]" style={{ animationDelay: '1.05s' }}>
          <p className="mb-1 text-[0.65rem] text-muted">Ти питаш пак</p>
          <p className="rounded-2xl rounded-bl-md border border-teal/35 bg-teal/10 px-3.5 py-2.5 text-sm text-ink">
            Живея ли в Африка?
          </p>
        </div>
        <div
          className="msg-in float-y mt-1 self-start"
          style={{ animationDelay: '1.35s', ['--r' as string]: '-1deg' }}
        >
          <p className="turn-pulse inline-flex items-center gap-2 rounded-xl border border-amber/45 bg-amber/15 px-3.5 py-2 font-display text-base font-bold text-amber">
            <span className="text-[0.65rem] font-semibold uppercase tracking-widest text-amber/70">Познаваш</span>
            жираф
          </p>
        </div>
      </div>

      <div className="border-t border-line px-4 py-3 text-center text-xs text-muted">
        Въпрос → отговор → смяна на ролите · 60 сек
      </div>
    </div>
  );
}
