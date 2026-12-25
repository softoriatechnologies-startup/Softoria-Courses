import React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-[transform,box-shadow,background-color,border-color,color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-brand-bg disabled:pointer-events-none disabled:opacity-50 hover:-translate-y-0.5 active:translate-y-0 motion-reduce:transform-none motion-reduce:transition-colors',
  {
    variants: {
      variant: {
        primary:
          'bg-brand-gold text-brand-bg shadow-sm shadow-brand-gold/20 hover:bg-brand-gold-hover hover:shadow-md hover:shadow-brand-gold/25',
        secondary:
          'border border-brand-border bg-brand-surface text-brand-text hover:border-brand-gold/60 hover:bg-brand-surface/80',
        ghost:
          'bg-transparent text-brand-text hover:bg-brand-surface hover:text-brand-gold',
        outline:
          'border border-brand-gold/40 bg-transparent text-brand-gold hover:bg-brand-gold/10',
      },
      size: {
        default: 'px-6 py-2.5',
        md: 'px-6 py-2.5',
        sm: 'px-4 py-1.5 text-xs',
        lg: 'px-7 py-3 text-base',
        icon: 'h-9 w-9 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'default',
    },
  }
);

const Button = React.forwardRef(function Button(
  { className, variant, size, asChild = false, type = 'button', ...props },
  ref
) {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
});

export { buttonVariants };
export default Button;
