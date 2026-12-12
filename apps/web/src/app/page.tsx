import { Suspense } from 'react';
import {
  LandingCtas,
  LandingCtasFallback,
  LandingHeaderAuth,
  LandingHeaderFallback,
} from '@/components/landing/LandingAuth';
import { LandingPreview } from '@/components/landing/LandingPreview';
import { Logo } from '@/components/ui/Logo';

const RULES = [
  {
    title: 'Виждаш тяхното лице',
    body: 'Портретът и името на опонента са пред теб. Твоите остават скрити до края — или до познаването.',
  },
  {
    title: 'Питаш с обикновен текст',
    body: 'Един свободен въпрос на ход. След отговора ролите се разменят.',
  },
  {
    title: 'Познай себе си',
    body: 'Целта не е да познаеш другия — а да разбереш коя личност си ти. 60 секунди на ход, до 20 хода.',
  },
] as const;

export default function Home() {
  return (
    <main className="relative isolate flex min-h-svh flex-1 flex-col overflow-x-hidden">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Logo size="sm" />
        <Suspense fallback={<LandingHeaderFallback />}>
          <LandingHeaderAuth />
        </Suspense>
      </header>

      <section className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-5 pb-16 pt-4 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pb-20">
        <div className="flex min-w-0 flex-col">
          <p className="rise-in brand-mark font-display text-[clamp(3.2rem,9vw,5.5rem)] font-semibold">
            Persona<em>lities</em>
          </p>

          <h1
            className="rise-in mt-6 max-w-lg font-display text-[clamp(1.65rem,3.2vw,2.35rem)] font-semibold leading-[1.2] tracking-tight text-ink"
            style={{ animationDelay: '0.08s' }}
          >
            Познай коя известна личност си — чрез въпроси и портрети
          </h1>

          <p
            className="rise-in mt-4 max-w-md text-base leading-relaxed text-ink-soft sm:text-lg"
            style={{ animationDelay: '0.14s' }}
          >
            Ти виждаш лицето на опонента. Той вижда твоето. Свободен разговор, 60 секунди на ход — побеждава, който
            познае <span className="font-semibold text-amber">себе си</span>.
          </p>

          <div className="rise-in mt-9" style={{ animationDelay: '0.22s' }}>
            <Suspense fallback={<LandingCtasFallback />}>
              <LandingCtas />
            </Suspense>
          </div>
        </div>

        <LandingPreview />
      </section>

      <section className="border-t border-line bg-bg-3/70">
        <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-teal">Как се играе</p>
          <h2 className="mt-3 max-w-xl font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Три правила. Без табла с числа.
          </h2>

          <ol className="mt-12 grid gap-10 md:grid-cols-3">
            {RULES.map((rule, i) => (
              <li key={rule.title} className="border-t border-line pt-6">
                <p className="font-display text-3xl italic text-amber/80">0{i + 1}</p>
                <h3 className="mt-3 font-display text-2xl font-semibold text-ink">{rule.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">{rule.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </main>
  );
}