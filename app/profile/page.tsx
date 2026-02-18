import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { getUserByEmail, getBetsForUser, getUserStats } from '@/lib/db';
import { getMarketTypeLabel } from '@/lib/utils';
import { Trophy, TrendingUp, TrendingDown, Clock } from 'lucide-react';
import Link from 'next/link';

export const revalidate = 60;

export default async function ProfilePage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/auth/signin');

  const user = getUserByEmail(session.user.email!);
  if (!user) redirect('/');

  const bets = getBetsForUser(user.id);
  const stats = getUserStats(user.id);
  const activeBets = bets.filter((b) => b.market_status === 'open' || b.market_status === 'locked');
  const settledBets = bets.filter((b) => b.status !== 'pending');

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="border-b border-[#e4e5e7] pb-6">
        <h1 className="font-serif text-3xl text-[#14120f] mb-1">Profile</h1>
        <p className="text-sm text-[#575760]">Your betting history and stats</p>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="border border-[#e4e5e7] rounded-[8px] bg-white p-4">
          <p className="text-xs text-[#575760] mb-1">Token Balance</p>
          <p className="font-serif text-2xl text-[#14120f]">{user.token_balance.toLocaleString()}</p>
        </div>
        <div className="border border-[#e4e5e7] rounded-[8px] bg-white p-4">
          <p className="text-xs text-[#575760] mb-1">Win Rate</p>
          <p className="font-serif text-2xl text-[#14120f]">{stats.winRate}%</p>
        </div>
        <div className="border border-[#e4e5e7] rounded-[8px] bg-white p-4">
          <p className="text-xs text-[#575760] mb-1">Total Bets</p>
          <p className="font-serif text-2xl text-[#14120f]">{stats.totalBets}</p>
        </div>
        <div className="border border-[#e4e5e7] rounded-[8px] bg-white p-4">
          <p className="text-xs text-[#575760] mb-1">Biggest Win</p>
          <p className="font-serif text-2xl text-[#14120f]">
            {stats.biggestWin > 0 ? `+${stats.biggestWin.toLocaleString()}` : '—'}
          </p>
        </div>
      </div>

      {/* Performance */}
      <div className="border border-[#e4e5e7] rounded-[8px] bg-white p-5">
        <h2 className="font-serif text-lg text-[#14120f] mb-4">Performance</h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#575760]">Total Winnings</span>
            <span className="text-sm font-semibold text-[#14120f]">
              {stats.totalWinnings.toLocaleString()} tokens
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#575760]">Total Staked</span>
            <span className="text-sm font-semibold text-[#14120f]">
              {stats.totalStaked.toLocaleString()} tokens
            </span>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-[#f7f8f9]">
            <span className="text-sm font-medium text-[#14120f]">Net P&L</span>
            <span className={`text-sm font-semibold flex items-center gap-1 ${
              stats.netPnL >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {stats.netPnL >= 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
              {stats.netPnL >= 0 ? '+' : ''}{stats.netPnL.toLocaleString()} tokens
            </span>
          </div>
        </div>
      </div>

      {/* Active Bets */}
      {activeBets.length > 0 && (
        <div>
          <h2 className="font-serif text-lg text-[#14120f] mb-3 flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Active Bets ({activeBets.length})
          </h2>
          <div className="border border-[#e4e5e7] rounded-[8px] bg-white divide-y divide-[#f7f8f9]">
            {activeBets.map((bet) => (
              <Link key={bet.id} href={`/market/${bet.market_id}`}>
                <div className="px-5 py-4 hover:bg-[#f7f8f9] transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#14120f] truncate">{bet.market_title}</p>
                      <p className="text-xs text-[#575760] mt-0.5">
                        {getMarketTypeLabel(bet.market_type)} · {bet.prediction}
                      </p>
                    </div>
                    <div className="text-right ml-4">
                      <p className="text-sm font-semibold text-[#14120f]">{bet.stake.toLocaleString()} tokens</p>
                      <p className="text-xs text-[#575760]">Potential: {bet.potential_payout.toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Bet History */}
      <div>
        <h2 className="font-serif text-lg text-[#14120f] mb-3">Bet History</h2>
        {settledBets.length === 0 ? (
          <div className="border border-[#e4e5e7] rounded-[8px] bg-white py-14 text-center">
            <p className="text-sm text-[#575760]">No settled bets yet.</p>
          </div>
        ) : (
          <div className="border border-[#e4e5e7] rounded-[8px] bg-white divide-y divide-[#f7f8f9]">
            {settledBets.map((bet) => (
              <Link key={bet.id} href={`/market/${bet.market_id}`}>
                <div className="px-5 py-4 hover:bg-[#f7f8f9] transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#14120f] truncate">{bet.market_title}</p>
                      <p className="text-xs text-[#575760] mt-0.5">
                        {getMarketTypeLabel(bet.market_type)} · {bet.prediction}
                      </p>
                    </div>
                    <div className="text-right ml-4">
                      {bet.status === 'won' ? (
                        <p className="text-sm font-semibold text-green-600">
                          +{bet.actual_payout?.toLocaleString() || 0} tokens
                        </p>
                      ) : bet.status === 'lost' ? (
                        <p className="text-sm font-semibold text-red-600">
                          -{bet.stake.toLocaleString()} tokens
                        </p>
                      ) : (
                        <p className="text-sm font-semibold text-[#575760]">
                          {bet.stake.toLocaleString()} tokens
                        </p>
                      )}
                      <p className="text-xs text-[#575760] capitalize">{bet.status}</p>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
