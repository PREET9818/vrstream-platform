import { cn } from '@/lib/utils';
interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> { variant?: 'default' | 'secondary' | 'outline' | 'vr'; }
export function Badge({ className, variant = 'default', ...p }: BadgeProps) {
  return <div className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
    variant === 'default' && 'bg-vr-primary/20 text-vr-accent border border-vr-primary/30',
    variant === 'secondary' && 'bg-surface-2 text-zinc-300 border border-surface-3',
    variant === 'outline' && 'border border-surface-2 text-zinc-400',
    variant === 'vr' && 'bg-vr-neon/20 text-vr-neon border border-vr-neon/30 font-display tracking-wider',
    className)} {...p} />;
}
