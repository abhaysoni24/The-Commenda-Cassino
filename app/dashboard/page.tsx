import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { fetchLiveStats } from '@/lib/hubspot';
import { buildRevenueTimeline, getHistoricalAverage, getBestMonth, getTotalHistoricalRevenue } from '@/lib/revenueData';
import { formatCurrency } from '@/lib/utils';
import RevenueChart from './RevenueChart';

export const revalidate = 300; // refresh every 5 mins

async function getLiveStats() {
  try { return await fetchLiveStats(); }
  catch { return { weeklyRevenue: 0, monthlyRevenue: 0, dailyLeads: 0, dailyMeetings: 0 }; }
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const stats = await getLiveStats();
  const timeline = buildRevenueTimeline(stats.monthlyRevenue);
  const avg = getHistoricalAverage();
  const best = getBestMonth();
  const total = getTotalHistoricalRevenue();
  const current = timeline[timeline.length - 1];
  const prev = timeline[timeline.length - 2];
  const vsLastMonth = current.revenue - prev.revenue;
  const vsAvg = current.revenue - avg;

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dayOfMonth = now.getDate();
  const monthProgress = Math.round((dayOfMonth / daysInMonth) * 100);
  const runRate = Math.round((stats.monthlyRevenue / dayOfMonth) * daysInMonth);

  return (
    <div className="space-y-8">

      {/* Header */}
      <div className="border-b border-[#e4e5e7] pb-6">
        <h1 className="font-serif text-3xl text-[#14120f] mb-1">Revenue Dashboard</h1>
        <p className="text-sm text-[#575760]">
          Historical data from Growth Metrics · Live data from HubSpot · Updated every 5 minutes
        </p>
      </div>

      {/* Current month KPIs */}
      <div>
        <p className="text-xs uppercase tracking-wider text-[#575760] font-medium mb-3">
          {current.month} — {dayOfMonth} of {daysInMonth} days ({monthProgress}% through month)
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">

          <div className="border border-[#e4e5e7] rounded-[8px] bg-white p-4 md:col-span-1">
            <p className="text-xs text-[#575760] mb-1">Revenue this month</p>
            <p className="font-serif text-2xl text-[#14120f]">{formatCurrency(stats.monthlyRevenue)}</p>
            <p className={`text-xs mt-1 font-medium ${vsLastMonth >= 0 ? 'text-green-600' : 'text-red-500'}`}>
              {vsLastMonth >= 0 ? '+' : ''}{formatCurrency(vsLastMonth)} vs last month
            </p>
          </div>

          <div className="border border-[#e4e5e7] rounded-[8px] bg-white p-4">
            <p className="text-xs text-[#575760] mb-1">Monthly run rate</p>
            <p className="font-serif text-2xl text-[#14120f]">{formatCurrency(runRate)}</p>
            <p className="text-xs text-[#575760] mt-1">At current pace</p>
          </div>

          <div className="border border-[#e4e5e7] rounded-[8px] bg-white p-4">
            <p className="text-xs text-[#575760] mb-1">9-month average</p>
            <p className="font-serif text-2xl text-[#14120f]">{formatCurrency(avg)}</p>
            <p className={`text-xs mt-1 font-medium ${vsAvg >= 0 ? 'text-green-600' : 'text-red-500'}`}>
              {vsAvg >= 0 ? '+' : ''}{formatCurrency(vsAvg)} vs avg
            </p>
          </div>

          <div className="border border-[#e4e5e7] rounded-[8px] bg-white p-4">
            <p className="text-xs text-[#575760] mb-1">Best month (historical)</p>
            <p className="font-serif text-2xl text-[#14120f]">{formatCurrency(best.revenue)}</p>
            <p className="text-xs text-[#575760] mt-1">{best.month}</p>
          </div>

        </div>
      </div>

      {/* Revenue chart */}
      <div className="border border-[#e4e5e7] rounded-[8px] bg-white p-5">
        <div className="flex items-start justify-between mb-5">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#575760] font-medium mb-0.5">Monthly New Revenue</p>
            <p className="text-xs text-[#575760]">Apr 2024 – present · Shaded = current month (live)</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-[#575760]">Total (Apr–Dec 2024)</p>
            <p className="font-semibold text-sm text-[#14120f]">{formatCurrency(total)}</p>
          </div>
        </div>
        <RevenueChart data={timeline} />
      </div>

      {/* Secondary stats */}
      <div>
        <p className="text-xs uppercase tracking-wider text-[#575760] font-medium mb-3">Live Pipeline (HubSpot)</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Weekly closed-won', value: formatCurrency(stats.weeklyRevenue), sub: 'This Thu–Thu' },
            { label: 'Cumulative revenue', value: formatCurrency(total + stats.monthlyRevenue), sub: 'Apr 2024 – today' },
            { label: "Today's new leads", value: String(stats.dailyLeads), sub: 'New HubSpot contacts' },
            { label: 'Meetings booked', value: String(stats.dailyMeetings), sub: 'Today' },
          ].map(({ label, value, sub }) => (
            <div key={label} className="border border-[#e4e5e7] rounded-[8px] bg-white p-4">
              <p className="text-xs text-[#575760] mb-1">{label}</p>
              <p className="font-serif text-xl text-[#14120f]">{value}</p>
              <p className="text-xs text-[#575760] mt-0.5">{sub}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Historical breakdown table */}
      <div className="border border-[#e4e5e7] rounded-[8px] bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-[#e4e5e7]">
          <p className="text-xs uppercase tracking-wider text-[#575760] font-medium">Monthly Breakdown</p>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#f7f8f9]">
              <th className="text-left px-5 py-3 text-xs text-[#575760] font-medium">Month</th>
              <th className="text-right px-5 py-3 text-xs text-[#575760] font-medium">New Revenue</th>
              <th className="text-right px-5 py-3 text-xs text-[#575760] font-medium hidden md:table-cell">vs Avg</th>
              <th className="text-right px-5 py-3 text-xs text-[#575760] font-medium hidden md:table-cell">Cumulative</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f7f8f9]">
            {timeline.map((row) => {
              const diff = row.revenue - avg;
              return (
                <tr key={row.month} className={row.isHistorical ? '' : 'bg-[#f7f8f9]'}>
                  <td className="px-5 py-3 text-[#14120f] font-medium">
                    {row.month}
                    {!row.isHistorical && (
                      <span className="ml-2 text-xs text-[#575760] font-normal">live</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold text-[#14120f]">
                    {formatCurrency(row.revenue)}
                  </td>
                  <td className="px-5 py-3 text-right hidden md:table-cell">
                    <span className={`text-xs font-medium ${diff >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                      {diff >= 0 ? '+' : ''}{formatCurrency(diff)}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right text-[#575760] hidden md:table-cell">
                    {formatCurrency(row.cumulative)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

    </div>
  );
}
