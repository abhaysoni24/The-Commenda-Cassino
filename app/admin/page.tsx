import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { getAllMarkets, getMarketBetStats } from '@/lib/db';
import AdminPanel from './AdminPanel';
import { Shield } from 'lucide-react';

export default async function AdminPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user.isAdmin) {
    redirect('/');
  }

  const markets = getAllMarkets();
  const marketsWithStats = markets.map((m) => ({
    ...m,
    ...getMarketBetStats(m.id),
  }));

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Shield className="h-6 w-6 text-amber-400" />
          Admin Panel
        </h1>
        <p className="text-muted-foreground mt-1">
          Create markets, lock, resolve & distribute payouts
        </p>
      </div>

      <AdminPanel markets={marketsWithStats} />
    </div>
  );
}
