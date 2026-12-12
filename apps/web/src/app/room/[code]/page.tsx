import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AppHeader } from '@/components/nav/AppHeader';
import { LobbyPanel } from '@/components/lobby/LobbyPanel';

export const metadata: Metadata = { title: 'Лоби' };

function LobbyFallback() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 py-24 text-muted">
      <span className="size-8 animate-spin rounded-full border-2 border-teal border-t-transparent" />
      <p>Зареждане на стаята…</p>
    </div>
  );
}

async function Lobby({ params }: { params: PageProps<'/room/[code]'>['params'] }) {
  const { code } = await params;
  return <LobbyPanel code={code.toUpperCase()} />;
}

export default function RoomPage({ params }: PageProps<'/room/[code]'>) {
  return (
    <>
      <AppHeader />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12">
        <Suspense fallback={<LobbyFallback />}>
          <Lobby params={params} />
        </Suspense>
      </main>
    </>
  );
}
