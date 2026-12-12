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
    title: 'Всеки има тайна личност',
    body: 'На теб се показват лицето и името на опонента. Твоите остават скрити — само той ги вижда.',
  },
  {
    title: 'Питаш с обикновен текст',
    body: 'Един свободен въпрос на ход. След отговора ролите се разменят автоматично.',
  },
  {
    title: 'Целта е да познаеш себе си',
    body: 'Познай своята личност преди опонента. Имате 60 секунди на ход и общо до 20 хода.',
  },
] as const;

export default function Home() {
  return (
    <main className="relative isolate flex min-h-svh flex-1 flex-col overflow-x-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-32 top-0 -z-10 size-[28rem] rounded-full bg-teal/12 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 top-40 -z-10 size-[24rem] rounded-full bg-amber/10 blur-3xl"
      />

      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo size="sm" />
        <Suspense fallback={<LandingHeaderFallback />}>
          <LandingHeaderAuth />
        </Suspense>
      </header>

      <section className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-8 px-5 pb-12 pt-2 sm:gap-10 sm:px-8 sm:pb-14 sm:pt-4 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:pb-16">
        <div className="flex min-w-0 flex-col">
          <p className="rise-in brand-mark font-display text-[clamp(2.4rem,6.5vw,3.75rem)] font-extrabold">
            Personalities
          </p>

          <h1
            className="rise-in mt-5 font-display text-[clamp(1.7rem,3.6vw,2.55rem)] font-bold leading-[1.18] tracking-tight text-ink"
            style={{ animationDelay: '0.08s' }}
          >
            1v1 игра с тайни думи — познай коя си ти
          </h1>

          <p
            className="rise-in mt-4 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg"
            style={{ animationDelay: '0.14s' }}
          >
            Това не е класическо „познай личността на другия“.{' '}
            <span className="font-semibold text-sage">Ти виждаш неговата личност</span>, а той вижда твоята. С
            въпроси и отговори трябва да разбереш <span className="font-semibold text-amber">своята</span>.
          </p>

          <dl
            className="rise-in mt-6 grid max-w-xl grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4"
            style={{ animationDelay: '0.2s' }}
          >
            <div>
              <dt className="text-muted">Играчи</dt>
              <dd className="mt-0.5 font-semibold text-ink">2 (1v1)</dd>
            </div>
            <div>
              <dt className="text-muted">Въпроси</dt>
              <dd className="mt-0.5 font-semibold text-ink">Свободен текст</dd>
            </div>
            <div>
              <dt className="text-muted">Ход</dt>
              <dd className="mt-0.5 font-semibold text-ink">60 секунди</dd>
            </div>
            <div>
              <dt className="text-muted">Победа</dt>
              <dd className="mt-0.5 font-semibold text-ink">Познай себе си</dd>
            </div>
          </dl>

          <div className="rise-in mt-8" style={{ animationDelay: '0.28s' }}>
            <Suspense fallback={<LandingCtasFallback />}>
              <LandingCtas />
            </Suspense>
          </div>
        </div>

        <LandingPreview />
      </section>

      <section className="border-t border-line bg-black/25">
        <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8 sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-teal">Как се играе</p>
          <h2 className="mt-3 max-w-2xl font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Три неща, които трябва да знаеш преди да започнеш
          </h2>

          <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
            {RULES.map((rule, i) => (
              <li key={rule.title} className="border-t border-line pt-5">
                <p className="font-mono text-sm text-amber">0{i + 1}</p>
                <h3 className="mt-2 font-display text-xl font-semibold text-ink">{rule.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted sm:text-[0.95rem]">{rule.body}</p>
              </li>
            ))}
          </ol>

          <div className="mt-12 max-w-3xl border-t border-line pt-8">
            <p className="text-sm font-semibold text-ink-soft">Накратко</p>
            <p className="mt-2 text-base leading-relaxed text-muted">
              Създаваш стая → каниш приятел → получавате личности → питате се на смени → който познае своята личност
              пръв, печели. Можеш да започнеш веднага като гост, без регистрация.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
