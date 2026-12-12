import type { Metadata } from 'next';
import { PlayPanel } from '@/components/lobby/PlayPanel';

export const metadata: Metadata = { title: 'Игра' };

export default function PlayPage() {
  return <PlayPanel />;
}
