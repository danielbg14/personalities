import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';

export default function AuthLayout({ children }: LayoutProps<'/'>) {
  return (
    <main className="relative mx-auto flex min-h-svh w-full max-w-md flex-1 flex-col justify-center px-5 py-10 sm:px-6">
      <div className="mb-10 flex justify-center">
        <Logo />
      </div>
      <div className="rise-in">{children}</div>
      <p className="mt-10 text-center text-sm text-muted">
        <Link href="/" className="transition-colors hover:text-ink">
          ← Към началото
        </Link>
      </p>
    </main>
  );
}
