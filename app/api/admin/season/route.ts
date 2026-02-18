import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { createSeason, resetSeason, getCurrentSeason } from '@/lib/db';

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user.isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { action, name, startDate, endDate } = body;

  if (action === 'create') {
    if (!name || !startDate || !endDate) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }
    const season = createSeason(name, startDate, endDate);
    return NextResponse.json({ success: true, season });
  }

  if (action === 'reset') {
    const currentSeason = getCurrentSeason();
    if (!currentSeason) {
      return NextResponse.json({ error: 'No current season found' }, { status: 400 });
    }
    resetSeason(currentSeason.id);
    return NextResponse.json({ success: true, message: 'Season reset complete' });
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user.isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const currentSeason = getCurrentSeason();
  return NextResponse.json({ currentSeason });
}
