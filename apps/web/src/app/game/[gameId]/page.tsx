import type { Metadata } from 'next';
import { Suspense } from 'react';
import { GameScreen } from '@/components/game/GameScreen';

export const metadata: Metadata = { title: 'Игра' };

function GameFallback() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 text-muted">
      <span className="size-8 animate-spin rounded-full border-2 border-teal border-t-transparent" />
      <p>Зареждане на играта…</p>
    </div>
  );
}

async function Game({ params }: { params: PageProps<'/game/[gameId]'>['params'] }) {
  const { gameId } = await params;
  return <GameScreen gameId={gameId} />;
}

export default function GamePage({ params }: PageProps<'/game/[gameId]'>) {
  return (
    <Suspense fallback={<GameFallback />}>
      <Game params={params} />
    </Suspense>
  );
}
