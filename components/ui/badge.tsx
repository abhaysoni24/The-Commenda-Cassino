import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'green' | 'blue' | 'orange' | 'purple' | 'pink' | 'red' | 'resolved';
}

function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium transition-colors border',
        {
          'bg-[#f7f8f9] text-[#14120f] border-[#e4e5e7]': variant === 'default',
          'bg-[#f7f8f9] text-[#14120f] border-[#e4e5e7]': variant === 'green',
          'bg-[#f7f8f9] text-[#14120f] border-[#e4e5e7]': variant === 'blue',
          'bg-[#f7f8f9] text-[#14120f] border-[#e4e5e7]': variant === 'orange',
          'bg-[#f7f8f9] text-[#14120f] border-[#e4e5e7]': variant === 'purple',
          'bg-[#f7f8f9] text-[#14120f] border-[#e4e5e7]': variant === 'pink',
          'bg-[#14120f] text-white border-[#14120f]': variant === 'red',
          'bg-[#f7f8f9] text-[#575760] border-[#e4e5e7]': variant === 'resolved',
        },
        className
      )}
      {...props}
    />
  );
}

export { Badge };
