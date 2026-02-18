import Link from 'next/link';
import { BetMarket } from '@/lib/constants';
import { Clock, Users } from 'lucide-react';
import { getTimeRemaining, getMarketTypeLabel } from '@/lib/utils';

interface MarketCardProps {
  market: BetMarket;
  betCount?: number;
  totalStaked?: number;
  userBet?: { prediction: string; stake: number } | null;
}

export function MarketCard({ market, betCount = 0, totalStaked = 0, userBet }: MarketCardProps) {
  const timeRemaining = getTimeRemaining(market.end_date);
  const isEnded = timeRemaining === 'Ended';

  return (
    <Link href={`/market/${market.id}`}>
      <div className="rounded-[8px] border border-[#e4e5e7] bg-white hover:border-[#14120f] transition-colors cursor-pointer group p-5">

        <div className="flex items-center justify-between mb-3">
          <span className="text-xs uppercase tracking-wider text-[#575760] font-medium">
            {getMarketTypeLabel(market.type)}
          </span>
          <div className="flex items-center gap-1 text-xs text-[#575760]">
            <Clock className="h-3 w-3" />
            <span className={isEnded ? 'text-[#14120f] font-medium' : ''}>{timeRemaining}</span>
          </div>
        </div>

        <h3 className="font-serif text-[15px] text-[#14120f] mb-2 leading-snug line-clamp-2 group-hover:text-[#1e73be] transition-colors">
          {market.title}
        </h3>

        {market.description && (
          <p className="text-xs text-[#575760] mb-4 line-clamp-2 leading-relaxed">
            {market.description}
          </p>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-[#f7f8f9]">
          <div className="flex items-center gap-1 text-xs text-[#575760]">
            <Users className="h-3 w-3" />
            <span>{betCount} {betCount === 1 ? 'bet' : 'bets'}</span>
            {totalStaked > 0 && <span>· {totalStaked.toLocaleString()} tokens</span>}
          </div>

          {userBet ? (
            <span className="text-xs font-medium border border-[#e4e5e7] rounded-full px-2 py-0.5 text-[#14120f]">
              You: {userBet.prediction}
            </span>
          ) : (
            <span className="text-xs text-[#1e73be] font-medium group-hover:underline">
              Place bet
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
