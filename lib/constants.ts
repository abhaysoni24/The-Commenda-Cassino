// Client-safe constants and types (no database imports)

export type MarketType = 'option' | 'closest_value';

export type MarketStatus = 'open' | 'locked' | 'resolved' | 'cancelled';

export interface BetMarket {
  id: string;
  type: MarketType;
  title: string;
  description: string;
  options: string[] | null; // JSON array for option markets; null for closest_value
  close_time: string | null; // optional close time; null = manual lock
  start_date: string;
  end_date: string; // kept for compatibility, can mirror close_time
  lock_date: string;
  status: MarketStatus;
  actual_value: number | null; // for closest_value: resolved number; for option: null
  winning_prediction: string | null; // for option: winning option text; for closest_value: null
  created_by: string;
  created_at: string;
}

export interface Bet {
  id: string;
  user_id: string;
  market_id: string;
  prediction: string; // option text OR numeric string for closest_value
  stake: number;
  potential_payout: number;
  actual_payout: number | null;
  status: 'pending' | 'won' | 'lost' | 'refunded';
  created_at: string;
}

export const MIN_STAKE = 1;
export const MAX_STAKE = 100000;
