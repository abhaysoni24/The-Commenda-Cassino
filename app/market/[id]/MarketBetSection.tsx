'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { BetMarket, Bet } from '@/lib/constants';
import { BetModal } from '@/components/BetModal';

interface MarketBetSectionProps {
  market: BetMarket;
  userBet: Bet | null;
}

export default function MarketBetSection({ market, userBet }: MarketBetSectionProps) {
  const { data: session } = useSession();
  const [showModal, setShowModal] = useState(false);

  if (!session) return null;

  if (market.status !== 'open') {
    return (
      <div className="border border-[#e4e5e7] rounded-[8px] bg-[#f7f8f9] p-4 text-center">
        <p className="text-sm text-[#575760]">This market is closed.</p>
      </div>
    );
  }

  if (userBet) {
    return (
      <div className="border border-[#e4e5e7] rounded-[8px] bg-white p-5">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-4 h-4 rounded-full bg-[#14120f] flex items-center justify-center">
            <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <p className="text-sm font-medium text-[#14120f]">Bet placed</p>
        </div>
        <div className="flex items-center gap-4 text-sm text-[#575760]">
          <span>Your pick: <strong className="text-[#14120f]">{userBet.prediction}</strong></span>
          <span>Stake: <strong className="text-[#14120f]">{userBet.stake} tokens</strong></span>
        </div>
        {userBet.status !== 'pending' && (
          <p className="text-xs text-[#575760] mt-2 capitalize">
            Result: {userBet.status === 'won' ? `Won ${userBet.actual_payout} tokens` : 'Lost'}
          </p>
        )}
      </div>
    );
  }

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className="w-full bg-[#14120f] text-white py-3 rounded-[8px] text-sm font-medium hover:bg-[#2a2724] transition-colors"
      >
        Place a bet
      </button>
      {showModal && <BetModal market={market} onClose={() => setShowModal(false)} />}
    </>
  );
}
