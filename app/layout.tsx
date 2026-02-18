import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';
import { Navbar } from '@/components/Navbar';

export const metadata: Metadata = {
  title: 'The Commenda Cassino',
  description: 'Internal prediction markets and token game',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <div className="min-h-screen bg-[#fffefc]">
            <Navbar />
            <main className="max-w-5xl mx-auto px-6 py-10">{children}</main>
          </div>
        </Providers>
      </body>
    </html>
  );
}
