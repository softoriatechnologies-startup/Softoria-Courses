import React from 'react';

const variants = {
  primary:
    'bg-brand-gold text-brand-bg hover:bg-brand-gold-hover focus-visible:ring-brand-gold',
  secondary:
    'bg-brand-surface text-brand-text border border-brand-border hover:border-brand-gold/60 focus-visible:ring-brand-gold',
  ghost:
    'bg-transparent text-brand-text hover:bg-brand-surface focus-visible:ring-brand-gold',
};

export default function Button({
  children,
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-bg disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant] || variants.primary} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
