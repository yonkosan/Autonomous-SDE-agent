import * as React from 'react';
import { cn } from '@/lib/utils';

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full rounded-md border border-slate-600 bg-slate-950 p-3 text-sm outline-none focus:border-indigo-500',
        className
      )}
      {...props}
    />
  );
}
