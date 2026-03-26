import { AlertCircle } from 'lucide-react';

interface AlertProps {
  message: string;
  variant?: 'error' | 'warning' | 'info';
}

export function Alert({ message, variant = 'error' }: AlertProps) {
  const styles = {
    error: 'bg-destructive/10 text-destructive border-destructive/20',
    warning: 'bg-warning/10 text-warning border-warning/20',
    info: 'bg-primary/10 text-primary border-primary/20',
  };

  return (
    <div className={`flex items-center gap-2 rounded-md border p-3 text-sm ${styles[variant]}`}>
      <AlertCircle className="h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
