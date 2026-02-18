import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { createMarket } from '@/lib/db';
import { randomUUID } from 'crypto';

export async function GET() {
  const { getAllMarkets } = await import('@/lib/db');
  const markets = getAllMarkets();
  return NextResponse.json({ markets });
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user.isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { type, title, description, options, close_time } = body;

  if (!type || !title) {
    return NextResponse.json({ error: 'Missing required fields: type, title' }, { status: 400 });
  }

  if (type !== 'option' && type !== 'closest_value') {
    return NextResponse.json({ error: 'Invalid market type. Use option or closest_value' }, { status: 400 });
  }

  if (type === 'option') {
    const opts = Array.isArray(options) ? options : [];
    if (opts.length < 2) {
      return NextResponse.json({ error: 'Option market must have at least 2 options' }, { status: 400 });
    }
  }

  const now = new Date().toISOString();
  const closeTime = close_time && String(close_time).trim() ? String(close_time).trim() : null;
  const endDate = closeTime || now;
  const lockDate = closeTime || endDate;

  const market = createMarket({
    id: randomUUID(),
    type,
    title,
    description: description ?? '',
    options: type === 'option' ? body.options : null,
    close_time: closeTime,
    start_date: now,
    end_date: endDate,
    lock_date: lockDate,
    created_by: session.user.email!,
  });

  return NextResponse.json({ market });
}
