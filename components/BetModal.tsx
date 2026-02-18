'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { BetMarket } from '@/lib/constants';
import { MIN_STAKE } from '@/lib/constants';
import { X } from 'lucide-react';

interface BetModalProps {
  market: BetMarket;
  onClose: () => void;
}

export function BetModal({ market, onClose }: BetModalProps) {
  const { data: session, update } = useSession();
  const router = useRouter();

  const options = market.type === 'option' ? (market.options || []) : [];
  const [prediction, setPrediction] = useState(market.type === 'option' ? '' : '');
  const [stake, setStake] = useState(MIN_STAKE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const balance = session?.user.tokenBalance ?? 0;
  const maxStake = Math.min(balance, 100000);

  async function handleBet() {
    if (market.type === 'option' && !options.includes(prediction)) {
      setError('Select an option.');
      return;
    }
    if (market.type === 'closest_value') {
      const num = Number(prediction);
      if (Number.isNaN(num)) {
        setError('Enter a valid number.');
        return;
      }
    }
    if (stake < MIN_STAKE || stake > maxStake) {
      setError(`Stake must be between ${MIN_STAKE} and ${maxStake} tokens.`);
      return;
    }
    if (stake > balance) {
      setError('Not enough tokens.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/bets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          market_id: market.id,
          prediction: market.type === 'option' ? prediction : String(prediction),
          stake,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Something went wrong.');
        return;
      }
      setSuccess(true);
      await update();
      setTimeout(() => {
        onClose();
        router.refresh();
      }, 1500);
    } catch {
      setError('Network error. Try again.');
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
        <div className="bg-white border border-[#e4e5e7] rounded-[8px] p-8 max-w-sm w-full text-center shadow-lg">
          <div className="w-10 h-10 rounded-full bg-[#14120f] flex items-center justify-center mx-auto mb-4">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h3 className="font-serif text-lg text-[#14120f] mb-1">Bet placed</h3>
          <p className="text-sm text-[#575760]">
            {stake} tokens on <strong className="text-[#14120f]">{prediction}</strong>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
      <div className="bg-white border border-[#e4e5e7] rounded-[8px] p-6 max-w-md w-full shadow-lg">
        <div className="flex items-start justify-between mb-5">
          <div>
            <h2 className="font-serif text-[17px] text-[#14120f] leading-snug">{market.title}</h2>
          </div>
          <button onClick={onClose} className="text-[#575760] hover:text-[#14120f] transition-colors p-1 -mt-1">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-between text-sm border border-[#e4e5e7] rounded-[8px] px-3 py-2.5 mb-5 bg-[#f7f8f9]">
          <span className="text-[#575760] text-xs uppercase tracking-wider">Your balance</span>
          <span className="font-semibold text-[#14120f]">{balance.toLocaleString()} tokens</span>
        </div>

        {market.type === 'option' ? (
          <div className="mb-5">
            <p className="text-xs uppercase tracking-wider text-[#575760] font-medium mb-2">Your option</p>
            <div className="grid grid-cols-2 gap-2">
              {options.map((opt) => (
                <button
                  key={opt}
                  onClick={() => setPrediction(opt)}
                  className={`py-3 rounded-[8px] text-sm font-medium transition-all border ${
                    prediction === opt
                      ? 'bg-[#14120f] text-white border-[#14120f]'
                      : 'bg-white text-[#575760] border-[#e4e5e7] hover:border-[#14120f] hover:text-[#14120f]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mb-5">
            <p className="text-xs uppercase tracking-wider text-[#575760] font-medium mb-2">Your prediction (number)</p>
            <input
              type="number"
              step="any"
              placeholder="e.g. 42.5"
              value={prediction}
              onChange={(e) => setPrediction(e.target.value)}
              className="w-full border border-[#e4e5e7] rounded-[8px] px-3 py-2.5 text-sm text-[#14120f] focus:outline-none focus:border-[#14120f]"
            />
          </div>
        )}

        <div className="mb-5">
          <p className="text-xs uppercase tracking-wider text-[#575760] font-medium mb-2">Stake (tokens)</p>
          <input
            type="number"
            min={MIN_STAKE}
            max={maxStake}
            value={stake}
            onChange={(e) => setStake(Number(e.target.value) || MIN_STAKE)}
            className="w-full border border-[#e4e5e7] rounded-[8px] px-3 py-2.5 text-sm text-center font-semibold text-[#14120f] focus:outline-none focus:border-[#14120f]"
          />
          <div className="flex gap-2 mt-2">
            {[MIN_STAKE, 50, 100, 250, 500].filter((a) => a <= maxStake).map((amount) => (
              <button
                key={amount}
                onClick={() => setStake(Math.min(amount, balance))}
                className="flex-1 text-xs py-1.5 rounded border border-[#e4e5e7] text-[#575760] hover:border-[#14120f] hover:text-[#14120f] transition-colors"
              >
                {amount}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p className="text-sm text-red-600 border border-red-200 bg-red-50 rounded-[8px] px-3 py-2 mb-4">{error}</p>
        )}

        <button
          onClick={handleBet}
          disabled={loading || (market.type === 'option' ? !prediction : prediction === '') || stake < MIN_STAKE}
          className="w-full bg-[#14120f] text-white py-3 rounded-[8px] text-sm font-medium hover:bg-[#2a2724] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {loading ? 'Placing bet...' : `Bet ${stake} tokens`}
        </button>
      </div>
    </div>
  );
}
