import * as React from 'react';
import { cn } from '@/lib/utils';

type BadgeVariant = 'default' | 'green' | 'blue' | 'orange' | 'purple' | 'pink' | 'red' | 'resolved';

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-[#f7f8f9] text-[#14120f] border-[#e4e5e7]',
  green: 'bg-[#f7f8f9] text-[#14120f] border-[#e4e5e7]',
  blue: 'bg-[#f7f8f9] text-[#14120f] border-[#e4e5e7]',
  orange: 'bg-[#f7f8f9] text-[#14120f] border-[#e4e5e7]',
  purple: 'bg-[#f7f8f9] text-[#14120f] border-[#e4e5e7]',
  pink: 'bg-[#f7f8f9] text-[#14120f] border-[#e4e5e7]',
  red: 'bg-[#14120f] text-white border-[#14120f]',
  resolved: 'bg-[#f7f8f9] text-[#575760] border-[#e4e5e7]',
};

function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium transition-colors border',
        variantClasses[variant ?? 'default'],
        className
      )}
      {...props}
    />
  );
}

export { Badge };
