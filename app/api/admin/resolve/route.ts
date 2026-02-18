import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { resolveMarket, resolveMarketBets, getMarketById } from '@/lib/db';

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user.isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { market_id, winning_option, actual_value } = body;

  if (!market_id) {
    return NextResponse.json({ error: 'Missing market_id' }, { status: 400 });
  }

  const market = getMarketById(market_id);
  if (!market) return NextResponse.json({ error: 'Market not found' }, { status: 404 });
  if (market.status !== 'open' && market.status !== 'locked') {
    return NextResponse.json({ error: 'Market is already resolved' }, { status: 400 });
  }

  if (market.type === 'option') {
    if (!winning_option || typeof winning_option !== 'string') {
      return NextResponse.json({ error: 'Option market requires winning_option' }, { status: 400 });
    }
    const options = market.options || [];
    if (!options.includes(winning_option)) {
      return NextResponse.json({ error: 'Invalid winning option' }, { status: 400 });
    }
  } else {
    if (actual_value === undefined || actual_value === null || Number.isNaN(Number(actual_value))) {
      return NextResponse.json({ error: 'Closest value market requires actual_value (number)' }, { status: 400 });
    }
  }

  const actualVal = market.type === 'closest_value' ? Number(actual_value) : null;
  const winningPred = market.type === 'option' ? winning_option : null;

  const winners = resolveMarketBets(market_id, market.type, winningPred, actualVal);
  resolveMarket(market_id, winningPred, actualVal);

  return NextResponse.json({ success: true, winners });
}
