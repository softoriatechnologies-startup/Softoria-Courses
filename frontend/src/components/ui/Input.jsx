import React from 'react';
import { cn } from '../../lib/utils';

const Input = React.forwardRef(function Input(
  { label, id, error, className, ...props },
  ref
) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-brand-text">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={id}
        className={cn(
          'flex w-full rounded-lg border border-brand-border bg-brand-bg px-3.5 py-2.5 text-sm text-brand-text shadow-inner shadow-black/20 transition-colors placeholder:text-brand-muted/70 focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/25 disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-red-500/60 focus:border-red-400 focus:ring-red-400/25',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
});

export default Input;
