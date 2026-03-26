import { cn } from '@/lib/utils';

interface GradientProgressProps {
  value: number;
  className?: string;
  size?: 'sm' | 'md';
}

export function GradientProgress({ value, className, size = 'sm' }: GradientProgressProps) {
  return (
    <div className={cn('w-full rounded-full bg-white/[0.08] overflow-hidden', size === 'sm' ? 'h-1.5' : 'h-2.5', className)}>
      <div
        className="h-full rounded-full gradient-primary transition-all duration-500 ease-out"
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}
