import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import {
  getUserByEmail,
  getMarketById,
  getUserBetForMarket,
  placeBetTransaction,
  getBetsForUser,
} from '@/lib/db';
import { MIN_STAKE, MAX_STAKE } from '@/lib/constants';
import { randomUUID } from 'crypto';

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { market_id, prediction, stake } = body;

  if (!market_id || prediction === undefined || prediction === null || !stake) {
    return NextResponse.json({ error: 'Missing required fields: market_id, prediction, stake' }, { status: 400 });
  }

  const stakeNum = Number(stake);
  if (!Number.isInteger(stakeNum) || stakeNum < MIN_STAKE || stakeNum > MAX_STAKE) {
    return NextResponse.json({ error: `Stake must be between ${MIN_STAKE} and ${MAX_STAKE} tokens` }, { status: 400 });
  }

  const user = getUserByEmail(session.user.email!);
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  if (user.token_balance < stakeNum) {
    return NextResponse.json({ error: 'Insufficient token balance' }, { status: 400 });
  }

  const market = getMarketById(market_id);
  if (!market) return NextResponse.json({ error: 'Market not found' }, { status: 404 });
  if (market.status !== 'open') {
    return NextResponse.json({ error: 'Market is not open for betting' }, { status: 400 });
  }

  const existingBet = getUserBetForMarket(user.id, market_id);
  if (existingBet) {
    return NextResponse.json({ error: 'You have already bet on this market' }, { status: 400 });
  }

  const predictionStr = String(prediction).trim();

  if (market.type === 'option') {
    const options = market.options || [];
    if (!options.includes(predictionStr)) {
      return NextResponse.json({ error: 'Invalid option' }, { status: 400 });
    }
  } else {
    const num = Number(prediction);
    if (Number.isNaN(num)) {
      return NextResponse.json({ error: 'Prediction must be a number' }, { status: 400 });
    }
  }

  const betId = randomUUID();

  try {
    placeBetTransaction(user.id, market_id, betId, predictionStr, stakeNum);
    return NextResponse.json({ success: true, betId });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    if (message.includes('UNIQUE constraint failed')) {
      return NextResponse.json({ error: 'You have already bet on this market' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to place bet' }, { status: 500 });
  }
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const user = getUserByEmail(session.user.email!);
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  const bets = getBetsForUser(user.id);
  return NextResponse.json({ bets });
}
