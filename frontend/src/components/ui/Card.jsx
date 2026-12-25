import React from 'react';
import { cn } from '../../lib/utils';

const Card = React.forwardRef(function Card({ children, className, ...props }, ref) {
  return (
    <div
      ref={ref}
      className={cn(
        'rounded-2xl border border-brand-border bg-brand-surface/95 p-6 shadow-sm shadow-black/30 backdrop-blur-sm transition-all duration-200',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
});

export default Card;
