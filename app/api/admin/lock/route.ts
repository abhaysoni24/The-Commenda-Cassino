import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { lockMarket, getMarketById } from '@/lib/db';

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user.isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { market_id } = body;

  if (!market_id) {
    return NextResponse.json({ error: 'Missing market_id' }, { status: 400 });
  }

  const market = getMarketById(market_id);
  if (!market) return NextResponse.json({ error: 'Market not found' }, { status: 404 });
  if (market.status !== 'open') {
    return NextResponse.json({ error: 'Market is not open (already locked or resolved)' }, { status: 400 });
  }

  lockMarket(market_id);
  return NextResponse.json({ success: true });
}
