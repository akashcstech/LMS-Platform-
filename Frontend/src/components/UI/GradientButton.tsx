import { ReactNode, ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import { Spinner } from '@/components/Common/Spinner';

interface GradientButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  loading?: boolean;
  variant?: 'primary' | 'outline';
  size?: 'sm' | 'md' | 'lg';
}

export function GradientButton({
  children,
  loading,
  variant = 'primary',
  size = 'md',
  className,
  disabled,
  ...props
}: GradientButtonProps) {
  const sizes = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-3 text-sm',
    lg: 'px-8 py-3.5 text-base',
  };

  return (
    <button
      disabled={disabled || loading}
      className={cn(
        'relative rounded-lg font-medium transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed',
        variant === 'primary' && 'gradient-primary text-primary-foreground hover:shadow-lg hover:shadow-primary/25 active:scale-[0.98]',
        variant === 'outline' && 'border border-white/[0.15] bg-white/[0.05] text-foreground hover:bg-white/[0.1] hover:border-white/[0.25]',
        sizes[size],
        className
      )}
      {...props}
    >
      {loading ? <Spinner className="h-4 w-4 mx-auto" /> : children}
    </button>
  );
}
