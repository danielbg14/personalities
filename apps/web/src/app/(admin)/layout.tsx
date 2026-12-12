import { AppHeader } from '@/components/nav/AppHeader';

export default function AdminLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      <AppHeader />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10">{children}</main>
    </>
  );
}
