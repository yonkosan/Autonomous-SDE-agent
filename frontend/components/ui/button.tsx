import * as React from 'react';
import { cn } from '@/lib/utils';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'secondary' | 'outline';
}

export function Button({ className, variant = 'default', ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        variant === 'default' && 'bg-indigo-600 hover:bg-indigo-500',
        variant === 'secondary' && 'bg-slate-700 hover:bg-slate-600',
        variant === 'outline' && 'border border-slate-600 hover:bg-slate-800',
        className
      )}
      {...props}
    />
  );
}
