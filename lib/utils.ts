import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTokens(amount: number): string {
  return amount.toLocaleString() + ' tokens';
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getTimeRemaining(endDate: string): string {
  const now = new Date().getTime();
  const end = new Date(endDate).getTime();
  const diff = end - now;

  if (diff <= 0) return 'Ended';

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  if (days > 0) return `${days}d ${hours}h remaining`;
  if (hours > 0) return `${hours}h ${minutes}m remaining`;
  return `${minutes}m remaining`;
}

export function getMarketTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    option: 'Option',
    closest_value: 'Closest Value',
  };
  return labels[type] ?? type;
}

export function getMarketTypeColor(type: string): string {
  const colors: Record<string, string> = {
    option: 'text-[#14120f] bg-[#f7f8f9] border-[#e4e5e7]',
    closest_value: 'text-[#14120f] bg-[#f7f8f9] border-[#e4e5e7]',
  };
  return colors[type] ?? 'text-[#14120f] bg-[#f7f8f9] border-[#e4e5e7]';
}

/**
 * Compute estimated payout multiplier for a given range
 * based on current pool distribution. Returns token amount.
 */
export function estimatePayout(
  stake: number,
  rangeStaked: number,
  totalStaked: number,
  totalPool: number
): number {
  if (totalPool === 0 || stake === 0) return stake;
  const projectedWinPool = rangeStaked + stake;
  const projectedTotal = totalPool + stake;
  const share = stake / projectedWinPool;
  const rawPayout = Math.floor(projectedTotal * share);
  return Math.max(rawPayout, stake);
}
