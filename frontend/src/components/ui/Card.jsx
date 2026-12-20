import React from 'react';

export default function Card({ children, className = '' }) {
  return (
    <div
      className={`rounded-xl border border-brand-border bg-brand-surface p-6 ${className}`}
    >
      {children}
    </div>
  );
}
