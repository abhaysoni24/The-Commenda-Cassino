import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getOpenMarkets, getMarketsByStatus, getBetsForUser, getUserByEmail, getUserStats } from '@/lib/db';
import Link from 'next/link';

export const revalidate = 60;

export default async function HomePage() {
  const session = await getServerSession(authOptions);
  const user = session ? getUserByEmail(session.user.email!) : null;
  const userBets = user ? getBetsForUser(user.id) : [];

  const openMarketIds = new Set(getOpenMarkets().map((m) => m.id));
  const lockedMarkets = getMarketsByStatus('locked');
  const lockedIds = new Set(lockedMarkets.map((m) => m.id));

  const activeBets = userBets.filter((b) => b.market_status === 'open' || b.market_status === 'locked');
  const resultsBets = userBets.filter((b) => b.market_status === 'resolved');

  const stats = user ? getUserStats(user.id) : null;

  return (
    <div className="space-y-10">
      <div className="border-b border-[#e4e5e7] pb-6">
        <h1 className="font-serif text-3xl text-[#14120f] mb-1">Dashboard</h1>
        <p className="text-sm text-[#575760]">Your balance and betting activity</p>
      </div>

      {user && (
        <>
          <div className="border border-[#e4e5e7] rounded-[8px] bg-white p-6">
            <p className="text-xs uppercase tracking-wider text-[#575760] font-medium mb-1">Current token balance</p>
            <p className="font-serif text-4xl text-[#14120f]">{user.token_balance.toLocaleString()}</p>
            <p className="text-sm text-[#575760] mt-1">tokens</p>
          </div>

          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="border border-[#e4e5e7] rounded-[8px] bg-white p-4">
                <p className="text-xs text-[#575760] mb-1">Wins</p>
                <p className="font-serif text-xl text-[#14120f]">{stats.wonBets}</p>
              </div>
              <div className="border border-[#e4e5e7] rounded-[8px] bg-white p-4">
                <p className="text-xs text-[#575760] mb-1">Losses</p>
                <p className="font-serif text-xl text-[#14120f]">{stats.lostBets}</p>
              </div>
              <div className="border border-[#e4e5e7] rounded-[8px] bg-white p-4">
                <p className="text-xs text-[#575760] mb-1">Win rate</p>
                <p className="font-serif text-xl text-[#14120f]">{stats.winRate}%</p>
              </div>
              <div className="border border-[#e4e5e7] rounded-[8px] bg-white p-4">
                <p className="text-xs text-[#575760] mb-1">Net P&L</p>
                <p className={`font-serif text-xl ${stats.netPnL >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {stats.netPnL >= 0 ? '+' : ''}{stats.netPnL} tokens
                </p>
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs uppercase tracking-wider text-[#575760] font-medium">My Active Bets</p>
              <Link href="/markets" className="text-xs text-[#1e73be] hover:underline">Markets</Link>
            </div>
            {activeBets.length === 0 ? (
              <div className="border border-[#e4e5e7] rounded-[8px] bg-white py-10 text-center">
                <p className="text-[#575760] text-sm">No active bets.</p>
                <Link href="/markets" className="text-xs text-[#1e73be] mt-2 inline-block hover:underline">Browse markets</Link>
              </div>
            ) : (
              <div className="border border-[#e4e5e7] rounded-[8px] bg-white divide-y divide-[#f7f8f9]">
                {activeBets.map((bet) => (
                  <Link key={bet.id} href={`/market/${bet.market_id}`}>
                    <div className="flex items-center justify-between px-5 py-3.5 hover:bg-[#f7f8f9]">
                      <div>
                        <p className="text-sm font-medium text-[#14120f]">{bet.market_title}</p>
                        <p className="text-xs text-[#575760]">
                          Your pick: {bet.prediction} · {bet.stake} tokens
                        </p>
                      </div>
                      <span className="text-xs font-medium text-[#575760] capitalize">{bet.market_status}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="text-xs uppercase tracking-wider text-[#575760] font-medium mb-3">My Results</p>
            {resultsBets.length === 0 ? (
              <div className="border border-[#e4e5e7] rounded-[8px] bg-white py-10 text-center">
                <p className="text-[#575760] text-sm">No resolved bets yet.</p>
              </div>
            ) : (
              <div className="border border-[#e4e5e7] rounded-[8px] bg-white divide-y divide-[#f7f8f9]">
                {resultsBets.map((bet) => (
                  <Link key={bet.id} href={`/market/${bet.market_id}`}>
                    <div className="flex items-center justify-between px-5 py-3.5 hover:bg-[#f7f8f9]">
                      <div>
                        <p className="text-sm font-medium text-[#14120f]">{bet.market_title}</p>
                        <p className="text-xs text-[#575760]">
                          Your pick: {bet.prediction} · {bet.stake} tokens
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-semibold ${bet.status === 'won' ? 'text-green-600' : 'text-red-600'}`}>
                          {bet.status === 'won' ? `+${bet.actual_payout ?? 0}` : `-${bet.stake}`} tokens
                        </p>
                        <p className="text-xs text-[#575760] capitalize">{bet.status}</p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {!session && (
        <div className="border border-[#e4e5e7] rounded-[8px] bg-white py-14 text-center">
          <p className="text-[#575760] text-sm">Sign in to see your dashboard and place bets.</p>
          <Link href="/auth/signin" className="text-sm text-[#1e73be] mt-2 inline-block hover:underline">Sign in</Link>
        </div>
      )}
    </div>
  );
}
