import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getAllUsers, getBetsForUser, getUserWeeklyPnL } from '@/lib/db';
import Image from 'next/image';
import { TrendingUp, TrendingDown } from 'lucide-react';

export const revalidate = 60;

export default async function LeaderboardPage() {
  const session = await getServerSession(authOptions);
  const users = getAllUsers();

  const usersWithStats = users.map((user) => {
    const bets = getBetsForUser(user.id);
    const wonBets = bets.filter((b) => b.status === 'won').length;
    const totalBets = bets.filter((b) => b.status !== 'pending').length;
    const winRate = totalBets > 0 ? Math.round((wonBets / totalBets) * 100) : 0;
    const weeklyPnL = getUserWeeklyPnL(user.id);
    return { ...user, wonBets, totalBets, winRate, weeklyPnL };
  });

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="border-b border-[#e4e5e7] pb-6">
        <h1 className="font-serif text-3xl text-[#14120f] mb-1">Leaderboard</h1>
        <p className="text-sm text-[#575760]">Token standings across the Commenda team</p>
      </div>

      <div className="border border-[#e4e5e7] rounded-[8px] bg-white divide-y divide-[#f7f8f9]">
        {usersWithStats.map((user, index) => {
          const isCurrentUser = session?.user.email === user.email;
          return (
            <div
              key={user.id}
              className={`flex items-center gap-4 px-5 py-4 ${isCurrentUser ? 'bg-[#f7f8f9]' : ''}`}
            >
              <span className="w-6 text-sm text-[#575760] font-medium text-center">
                {index + 1}
              </span>

              <div className="w-8 h-8 rounded-full overflow-hidden bg-[#f7f8f9] flex items-center justify-center shrink-0">
                {user.image ? (
                  <Image src={user.image} alt={user.name} width={32} height={32} className="grayscale" />
                ) : (
                  <span className="text-sm font-medium text-[#14120f]">{user.name[0]?.toUpperCase()}</span>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[#14120f] truncate">
                  {user.name}
                  {isCurrentUser && <span className="text-[#575760] ml-1.5 text-xs font-normal">(you)</span>}
                </p>
                <p className="text-xs text-[#575760]">
                  {user.totalBets} bets · {user.winRate}% win rate
                </p>
              </div>

              <div className="text-right">
                <p className="text-sm font-semibold text-[#14120f]">{user.token_balance.toLocaleString()}</p>
                <p className="text-xs text-[#575760]">tokens</p>
                {user.weeklyPnL !== 0 && (
                  <p className={`text-xs flex items-center justify-end gap-0.5 mt-0.5 ${
                    user.weeklyPnL >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {user.weeklyPnL >= 0 ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : (
                      <TrendingDown className="h-3 w-3" />
                    )}
                    {user.weeklyPnL >= 0 ? '+' : ''}{user.weeklyPnL.toLocaleString()} this week
                  </p>
                )}
              </div>
            </div>
          );
        })}

        {users.length === 0 && (
          <div className="py-14 text-center">
            <p className="text-sm text-[#575760]">No users yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
