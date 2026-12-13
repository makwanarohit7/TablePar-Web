import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { PosStoreProvider } from '@/lib/store';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Arkabyte Tablepar — Multi-Tenant Restaurant POS',
  description:
    'Multi-tenant restaurant table management, order taking, invoice billing, and daily sales platform.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <PosStoreProvider>{children}</PosStoreProvider>
      </body>
    </html>
  );
}
