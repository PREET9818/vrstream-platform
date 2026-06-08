import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vr-accent disabled:opacity-50 disabled:cursor-not-allowed',
  { variants: {
    variant: {
      default: 'bg-vr-primary text-white hover:bg-vr-secondary shadow-vr-glow-sm hover:shadow-vr-glow',
      secondary: 'bg-surface-2 text-zinc-200 hover:bg-surface-3 border border-surface-3',
      ghost: 'hover:bg-surface-2 text-zinc-300 hover:text-zinc-100',
      destructive: 'bg-red-600 text-white hover:bg-red-700',
      outline: 'border border-surface-3 bg-transparent hover:bg-surface-2 text-zinc-300',
      link: 'text-vr-accent underline-offset-4 hover:underline',
    },
    size: {
      default: 'h-10 px-4 py-2',
      sm: 'h-8 px-3 text-xs',
      lg: 'h-12 px-6 text-base',
      icon: 'h-10 w-10',
    },
  }, defaultVariants: { variant: 'default', size: 'default' } }
);
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> { asChild?: boolean; }
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : 'button';
  return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
});
Button.displayName = 'Button';
