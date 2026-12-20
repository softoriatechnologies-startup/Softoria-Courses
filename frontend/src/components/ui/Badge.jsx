import React from 'react';

export default function Badge({ children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border border-brand-gold/30 bg-brand-gold/10 px-2.5 py-0.5 text-xs font-semibold text-brand-gold ${className}`}
    >
      {children}
    </span>
  );
}
