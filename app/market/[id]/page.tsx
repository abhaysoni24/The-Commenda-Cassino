import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getMarketById, getUserByEmail, getUserBetForMarket, getMarketBetStats } from '@/lib/db';
import { notFound } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import MarketBetSection from './MarketBetSection';
import { Clock, Users, Coins } from 'lucide-react';

function formatCloseTime(closeTime: string | null) {
  if (!closeTime) return 'Manual lock';
  try {
    return new Date(closeTime).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  } catch {
    return 'Manual lock';
  }
}

export default async function MarketPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  const market = getMarketById(params.id);

  if (!market) notFound();

  const user = session ? getUserByEmail(session.user.email!) : null;
  const userBet = user ? getUserBetForMarket(user.id, market.id) : null;
  const stats = getMarketBetStats(market.id);

  const optionsOrPredictions = market.type === 'option' ? (market.options || []) : [];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[#f7f8f9] border border-[#e4e5e7] text-[#14120f]">
            {market.type === 'option' ? 'Option' : 'Closest Value'}
          </span>
          <span className="text-xs font-medium px-2 py-0.5 rounded-full border border-[#e4e5e7] text-[#575760] capitalize">
            {market.status}
          </span>
        </div>
        <h1 className="text-2xl font-bold mb-2">{market.title}</h1>
        {market.description && <p className="text-[#575760] text-sm">{market.description}</p>}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-1.5 text-xs text-[#575760] mb-1">
              <Coins className="h-3 w-3" />
              Pot
            </div>
            <p className="font-semibold text-sm">{stats.totalStaked.toLocaleString()} tokens</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-1.5 text-xs text-[#575760] mb-1">
              <Users className="h-3 w-3" />
              Participants
            </div>
            <p className="font-semibold text-sm">{stats.betCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-1.5 text-xs text-[#575760] mb-1">
              <Clock className="h-3 w-3" />
              Close
            </div>
            <p className="font-semibold text-sm">{formatCloseTime(market.close_time)}</p>
          </CardContent>
        </Card>
      </div>

      {stats.betCount > 0 && (market.type === 'option' ? optionsOrPredictions.length > 0 : true) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Token distribution</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {market.type === 'option'
              ? optionsOrPredictions.map((opt) => {
                  const predStats = stats.breakdown[opt] ?? { count: 0, staked: 0 };
                  const pct = stats.totalStaked > 0 ? (predStats.staked / stats.totalStaked) * 100 : 0;
                  return (
                    <div key={opt} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium">{opt}</span>
                        <span className="text-[#575760]">
                          {predStats.count} bets · {predStats.staked} tokens ({pct.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="h-3 bg-[#f7f8f9] rounded-full overflow-hidden border border-[#e4e5e7]">
                        <div className="h-full rounded-full bg-[#1e73be]" style={{ width: `${Math.max(pct, 2)}%` }} />
                      </div>
                    </div>
                  );
                })
              : (
                <p className="text-xs text-[#575760]">
                  {stats.betCount} prediction(s). Actual value and winner(s) shown after resolution.
                </p>
              )}
          </CardContent>
        </Card>
      )}

      <MarketBetSection market={market} userBet={userBet ?? null} />

      {market.status === 'resolved' && (
        <Card className="border-green-500/30 bg-green-500/5">
          <CardContent className="p-4">
            <p className="text-sm font-bold text-green-600 mb-1">Resolved</p>
            {market.type === 'option' && market.winning_prediction && (
              <p className="text-sm text-[#575760]">Winning option: <strong className="text-[#14120f]">{market.winning_prediction}</strong></p>
            )}
            {market.type === 'closest_value' && market.actual_value != null && (
              <p className="text-sm text-[#575760]">Actual value: <strong className="text-[#14120f]">{market.actual_value}</strong></p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
