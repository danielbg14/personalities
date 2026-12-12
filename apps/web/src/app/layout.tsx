import type { Metadata, Viewport } from 'next';
import { Fraunces, Source_Sans_3 } from 'next/font/google';
import './globals.css';

// Fraunces ships only latin/latin-ext/vietnamese subsets on Google Fonts, so Cyrillic
// glyphs in display text fall back to Source Sans 3 (see --font-display in globals.css).
const fraunces = Fraunces({
  variable: '--font-fraunces',
  subsets: ['latin', 'latin-ext'],
  axes: ['SOFT', 'WONK', 'opsz'],
  style: ['normal', 'italic'],
  display: 'swap',
});

const sourceSans = Source_Sans_3({
  variable: '--font-source-sans',
  subsets: ['latin', 'cyrillic', 'cyrillic-ext'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Personalities – играта на тайните думи',
    template: '%s · Personalities',
  },
  description: '1v1 игра с тайни личности и свободен разговор. Задавай въпроси, отговаряй и познай личността навреме.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#05090d',
  colorScheme: 'dark',
  viewportFit: 'cover',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="bg" className={`${fraunces.variable} ${sourceSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col overflow-x-hidden bg-bg text-ink">{children}</body>
    </html>
  );
}
