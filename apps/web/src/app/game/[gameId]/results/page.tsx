import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ResultsScreen } from '@/components/game/ResultsScreen';

export const metadata: Metadata = { title: 'Резултат' };

function ResultsFallback() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 text-muted">
      <span className="size-8 animate-spin rounded-full border-2 border-teal border-t-transparent" />
      <p>Зареждане на резултата…</p>
    </div>
  );
}

async function Results({ params }: { params: PageProps<'/game/[gameId]/results'>['params'] }) {
  const { gameId } = await params;
  return <ResultsScreen gameId={gameId} />;
}

export default function ResultsPage({ params }: PageProps<'/game/[gameId]/results'>) {
  return (
    <Suspense fallback={<ResultsFallback />}>
      <Results params={params} />
    </Suspense>
  );
}
