import type { Metadata } from 'next';
import { ProfilePanel } from '@/components/profile/ProfilePanel';

export const metadata: Metadata = { title: 'Профил' };

export default function ProfilePage() {
  return <ProfilePanel />;
}
