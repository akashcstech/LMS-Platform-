import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
}

export function GlassCard({ children, className, hover = false, onClick }: GlassCardProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'glass rounded-xl p-6',
        hover && 'cursor-pointer transition-all duration-300 hover:scale-[1.02] hover:bg-white/[0.1] hover:glow-sm hover:border-white/[0.2]',
        onClick && 'cursor-pointer',
        className
      )}
    >
      {children}
    </div>
  );
}
