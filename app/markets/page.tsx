import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getMarketsByStatus, getUserByEmail, getBetsForUser, getMarketBetStats } from '@/lib/db';
import Link from 'next/link';

export const revalidate = 30;

function formatCloseTime(closeTime: string | null) {
  if (!closeTime) return 'Manual lock';
  try {
    return new Date(closeTime).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  } catch {
    return 'Manual lock';
  }
}

export default async function MarketsPage() {
  const session = await getServerSession(authOptions);
  const openMarkets = getMarketsByStatus('open');
  const lockedMarkets = getMarketsByStatus('locked');
  const resolvedMarkets = getMarketsByStatus('resolved');

  const user = session ? getUserByEmail(session.user.email!) : null;
  const userBets = user ? getBetsForUser(user.id) : [];
  const userBetMap = Object.fromEntries(userBets.map((b) => [b.market_id, b]));

  const withStats = (list: ReturnType<typeof getMarketsByStatus>) =>
    list.map((m) => ({ ...m, ...getMarketBetStats(m.id), userBet: userBetMap[m.id] ?? null }));

  const openWithStats = withStats(openMarkets);
  const lockedWithStats = withStats(lockedMarkets);
  const resolvedWithStats = withStats(resolvedMarkets);

  const Section = ({
    title,
    markets,
  }: {
    title: string;
    markets: typeof openWithStats;
  }) => (
    <div>
      <h2 className="text-sm font-semibold text-[#575760] uppercase tracking-wider mb-3">{title}</h2>
      {markets.length === 0 ? (
        <p className="text-sm text-[#575760] py-4">None</p>
      ) : (
        <div className="space-y-8">
          {markets.map((market) => (
            <Link key={market.id} href={`/market/${market.id}`}>
              <div className="border border-[#e4e5e7] rounded-[8px] bg-white p-4 hover:border-[#14120f] transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-[#14120f]">{market.title}</p>
                    <p className="text-xs text-[#575760] mt-0.5">
                      {market.type === 'option' ? 'Option' : 'Closest Value'} · {market.betCount} participants · {market.totalStaked} tokens in pot
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-medium text-[#14120f] capitalize">{market.status}</p>
                    <p className="text-xs text-[#575760]">{formatCloseTime(market.close_time)}</p>
                  </div>
                </div>
                {market.userBet && (
                  <p className="text-xs text-[#1e73be] mt-2">Your bet: {market.userBet.prediction} — {market.userBet.stake} tokens</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-10">
      <div className="border-b border-[#e4e5e7] pb-6">
        <h1 className="font-serif text-3xl text-[#14120f] mb-1">Markets</h1>
        <p className="text-sm text-[#575760]">Place bets with your tokens. One bet per market.</p>
      </div>

      <Section title="Open" markets={openWithStats} />
      <Section title="Locked" markets={lockedWithStats} />
      <Section title="Resolved" markets={resolvedWithStats} />
    </div>
  );
}
