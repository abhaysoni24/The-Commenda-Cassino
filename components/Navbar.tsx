'use client';

import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { LogOut } from 'lucide-react';

export function Navbar() {
  const { data: session } = useSession();
  const pathname = usePathname();

  const navLinks = [
    { href: '/', label: 'Dashboard' },
    { href: '/markets', label: 'Markets' },
    { href: '/leaderboard', label: 'Leaderboard' },
    { href: '/profile', label: 'Profile' },
    ...(session?.user.isAdmin ? [{ href: '/admin', label: 'Admin' }] : []),
  ];

  return (
    <nav className="border-b border-[#e4e5e7] bg-[#fffefc] sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 text-[17px] text-[#14120f] tracking-wide font-medium">
          <img src="/logo.png" alt="" className="h-8 w-8 shrink-0" width={32} height={32} />
          The Commenda <span className="text-[#575760] font-normal">Cassino</span>
        </Link>

        {/* Nav links */}
        {session && (
          <div className="flex items-center gap-0.5">
            {navLinks.map(({ href, label }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  className={`px-3 py-1.5 rounded text-sm transition-colors ${
                    active
                      ? 'text-[#14120f] font-medium bg-[#f7f8f9]'
                      : 'text-[#575760] hover:text-[#14120f] hover:bg-[#f7f8f9]'
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </div>
        )}

        {/* Right side */}
        {session ? (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 border border-[#e4e5e7] rounded px-3 py-1.5 text-sm">
              <span className="text-[#575760] text-xs uppercase tracking-wider">Tokens</span>
              <span className="font-semibold text-[#14120f]">
                {session.user.tokenBalance?.toLocaleString() ?? '...'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {session.user.image && (
                <Image
                  src={session.user.image}
                  alt={session.user.name ?? ''}
                  width={26}
                  height={26}
                  className="rounded-full grayscale opacity-80"
                />
              )}
              <button
                onClick={() => signOut()}
                className="p-1.5 rounded text-[#575760] hover:text-[#14120f] hover:bg-[#f7f8f9] transition-colors"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <Link
            href="/auth/signin"
            className="bg-[#14120f] text-white px-4 py-1.5 rounded text-sm font-medium hover:bg-[#2a2724] transition-colors"
          >
            Sign in
          </Link>
        )}
      </div>
    </nav>
  );
}
