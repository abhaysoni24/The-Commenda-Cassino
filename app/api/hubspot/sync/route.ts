import { NextRequest, NextResponse } from 'next/server';
import { autoLockMarkets } from '@/lib/db';

export async function GET(request: NextRequest) {
  const cronSecret =
    request.headers.get('x-cron-secret') ??
    request.headers.get('authorization')?.replace('Bearer ', '');

  if (cronSecret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const lockedCount = autoLockMarkets();
    return NextResponse.json({ success: true, locked: lockedCount });
  } catch (err) {
    console.error('Sync error:', err);
    return NextResponse.json({ error: 'Sync failed' }, { status: 500 });
  }
}
