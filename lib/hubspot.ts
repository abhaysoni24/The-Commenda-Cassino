const HUBSPOT_BASE = 'https://api.hubapi.com';

function getHeaders() {
  return {
    Authorization: `Bearer ${process.env.HUBSPOT_PRIVATE_TOKEN}`,
    'Content-Type': 'application/json',
  };
}

function getWeekStart(): string {
  const now = new Date();
  const day = now.getDay();
  // Week starts Thursday (day 4)
  const diff = (day >= 4 ? day - 4 : day + 3);
  const thursday = new Date(now);
  thursday.setDate(now.getDate() - diff);
  thursday.setHours(0, 0, 0, 0);
  return thursday.toISOString();
}

function getMonthStart(): string {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
}

function getDayStart(): string {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now.toISOString();
}

async function fetchAllDeals(filterGroups: object[]): Promise<{ amount: string }[]> {
  const deals: { amount: string }[] = [];
  let after: string | undefined;

  do {
    const body: Record<string, unknown> = {
      filterGroups,
      properties: ['amount', 'closedate', 'hs_is_closed_won'],
      limit: 200,
    };
    if (after) body.after = after;

    const res = await fetch(`${HUBSPOT_BASE}/crm/v3/objects/deals/search`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(body),
    });

    if (!res.ok) break;

    const data = await res.json();
    deals.push(...(data.results || []));
    after = data.paging?.next?.after;
  } while (after);

  return deals;
}

export async function fetchWeeklyClosedWonRevenue(): Promise<number> {
  const weekStart = getWeekStart();
  const deals = await fetchAllDeals([
    {
      filters: [
        { propertyName: 'hs_is_closed_won', operator: 'EQ', value: 'true' },
        { propertyName: 'closedate', operator: 'GTE', value: weekStart },
      ],
    },
  ]);

  return deals.reduce((sum, d) => sum + (parseFloat(d.amount) || 0), 0);
}

export async function fetchMonthlyClosedWonRevenue(): Promise<number> {
  const monthStart = getMonthStart();
  const deals = await fetchAllDeals([
    {
      filters: [
        { propertyName: 'hs_is_closed_won', operator: 'EQ', value: 'true' },
        { propertyName: 'closedate', operator: 'GTE', value: monthStart },
      ],
    },
  ]);

  return deals.reduce((sum, d) => sum + (parseFloat(d.amount) || 0), 0);
}

export async function fetchDailyNewContacts(): Promise<number> {
  const dayStart = getDayStart();
  let total = 0;
  let after: string | undefined;

  do {
    const body: Record<string, unknown> = {
      filterGroups: [
        {
          filters: [
            { propertyName: 'createdate', operator: 'GTE', value: dayStart },
          ],
        },
      ],
      properties: ['createdate'],
      limit: 200,
    };
    if (after) body.after = after;

    const res = await fetch(`${HUBSPOT_BASE}/crm/v3/objects/contacts/search`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(body),
    });

    if (!res.ok) break;

    const data = await res.json();
    total += data.results?.length ?? 0;
    after = data.paging?.next?.after;
  } while (after);

  return total;
}

export async function fetchDailyMeetings(): Promise<number> {
  const dayStart = getDayStart();
  let total = 0;
  let after: string | undefined;

  do {
    const body: Record<string, unknown> = {
      filterGroups: [
        {
          filters: [
            { propertyName: 'hs_createdate', operator: 'GTE', value: dayStart },
          ],
        },
      ],
      properties: ['hs_createdate'],
      limit: 200,
    };
    if (after) body.after = after;

    const res = await fetch(`${HUBSPOT_BASE}/crm/v3/objects/meetings/search`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(body),
    });

    if (!res.ok) break;

    const data = await res.json();
    total += data.results?.length ?? 0;
    after = data.paging?.next?.after;
  } while (after);

  return total;
}

export async function fetchLiveStats() {
  const [weeklyRevenue, monthlyRevenue, dailyLeads, dailyMeetings] = await Promise.all([
    fetchWeeklyClosedWonRevenue(),
    fetchMonthlyClosedWonRevenue(),
    fetchDailyNewContacts(),
    fetchDailyMeetings(),
  ]);

  return { weeklyRevenue, monthlyRevenue, dailyLeads, dailyMeetings };
}

export function getLeadsRange(count: number): string {
  if (count <= 5) return '0-5';
  if (count <= 10) return '6-10';
  if (count <= 20) return '11-20';
  return '20+';
}

export function getMeetingsRange(count: number): string {
  if (count <= 5) return '0-5';
  if (count <= 10) return '6-10';
  if (count <= 20) return '11-20';
  return '20+';
}
