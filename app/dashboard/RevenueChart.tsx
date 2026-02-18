'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { MonthlyRevenue } from '@/lib/revenueData';

interface Props {
  data: MonthlyRevenue[];
}

function formatK(value: number) {
  if (value >= 1000) return `$${(value / 1000).toFixed(0)}k`;
  return `$${value}`;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const d = payload[0].payload as MonthlyRevenue;
    return (
      <div className="bg-white border border-[#e4e5e7] rounded-[8px] px-4 py-3 shadow-sm text-sm">
        <p className="font-medium text-[#14120f] mb-1">{d.month}{!d.isHistorical ? ' (live)' : ''}</p>
        <p className="text-[#575760]">Revenue: <strong className="text-[#14120f]">${d.revenue.toLocaleString()}</strong></p>
        <p className="text-[#575760]">Cumulative: <strong className="text-[#14120f]">${d.cumulative.toLocaleString()}</strong></p>
      </div>
    );
  }
  return null;
};

export default function RevenueChart({ data }: Props) {
  const avg = data
    .filter((d) => d.isHistorical)
    .reduce((sum, d) => sum + d.revenue, 0) / data.filter((d) => d.isHistorical).length;

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 4, right: 4, left: 4, bottom: 0 }} barSize={32}>
        <CartesianGrid vertical={false} stroke="#f0f0ee" />
        <XAxis
          dataKey="shortMonth"
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 11, fill: '#575760' }}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          tickFormatter={formatK}
          tick={{ fontSize: 11, fill: '#575760' }}
          width={44}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f7f8f9' }} />
        <ReferenceLine
          y={avg}
          stroke="#14120f"
          strokeDasharray="3 3"
          strokeOpacity={0.3}
          label={{ value: 'avg', position: 'right', fontSize: 10, fill: '#575760' }}
        />
        <Bar dataKey="revenue" radius={[3, 3, 0, 0]}>
          {data.map((entry) => (
            <Cell
              key={entry.month}
              fill={entry.isHistorical ? '#14120f' : '#1e73be'}
              opacity={entry.isHistorical ? 0.85 : 1}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
