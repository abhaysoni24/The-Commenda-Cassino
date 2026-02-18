// Historical monthly revenue from Growth Metrics Google Sheet (row 50: Total New Revenue)
// Source: https://docs.google.com/spreadsheets/d/1-yaPwu_8oOjD-LH6Xt6m0TDpDNBoYzd3rkcZwRZ5gkU

export interface MonthlyRevenue {
  month: string;       // e.g. "Apr 2024"
  shortMonth: string;  // e.g. "Apr"
  revenue: number;
  cumulative: number;
  isHistorical: boolean;
}

const HISTORICAL: { month: string; shortMonth: string; revenue: number }[] = [
  { month: 'Apr 2024', shortMonth: 'Apr',  revenue: 119488 },
  { month: 'May 2024', shortMonth: 'May',  revenue: 105476 },
  { month: 'Jun 2024', shortMonth: 'Jun',  revenue:  28650 },
  { month: 'Jul 2024', shortMonth: 'Jul',  revenue:  92582 },
  { month: 'Aug 2024', shortMonth: 'Aug',  revenue:  77200 },
  { month: 'Sep 2024', shortMonth: 'Sep',  revenue:  43050 },
  { month: 'Oct 2024', shortMonth: 'Oct',  revenue:  54850 },
  { month: 'Nov 2024', shortMonth: 'Nov',  revenue: 105070 },
  { month: 'Dec 2024', shortMonth: 'Dec',  revenue:  74250 },
];

export function buildRevenueTimeline(liveMonthlyRevenue: number): MonthlyRevenue[] {
  const now = new Date();
  const currentMonthLabel = now.toLocaleString('en-US', { month: 'short', year: 'numeric' });
  const currentShortMonth = now.toLocaleString('en-US', { month: 'short' });

  // Build cumulative
  let cumulative = 0;
  const historical: MonthlyRevenue[] = HISTORICAL.map((m) => {
    cumulative += m.revenue;
    return { ...m, cumulative, isHistorical: true };
  });

  // Add current month (live from HubSpot)
  const currentCumulative = cumulative + liveMonthlyRevenue;
  const current: MonthlyRevenue = {
    month: currentMonthLabel,
    shortMonth: currentShortMonth,
    revenue: liveMonthlyRevenue,
    cumulative: currentCumulative,
    isHistorical: false,
  };

  return [...historical, current];
}

export function getHistoricalAverage(): number {
  const total = HISTORICAL.reduce((sum, m) => sum + m.revenue, 0);
  return Math.round(total / HISTORICAL.length);
}

export function getBestMonth(): { month: string; revenue: number } {
  return HISTORICAL.reduce((best, m) => m.revenue > best.revenue ? m : best, HISTORICAL[0]);
}

export function getTotalHistoricalRevenue(): number {
  return HISTORICAL.reduce((sum, m) => sum + m.revenue, 0);
}
