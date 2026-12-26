import { Coins } from 'lucide-react';

interface CoinIconProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function GoldCoinIcon({ size = 'md', className = '' }: CoinIconProps) {
  const dims = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-8 h-8' : 'w-5 h-5';
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 text-amber-950 shadow-[inset_0_1px_1px_rgba(255,255,255,0.75),0_2px_6px_rgba(245,158,11,0.45)] shrink-0 ${dims} ${className}`}
      aria-hidden="true"
    >
      <Coins className={size === 'sm' ? 'w-2.5 h-2.5' : size === 'lg' ? 'w-4 h-4' : 'w-3 h-3'} strokeWidth={2.5} />
    </span>
  );
}
