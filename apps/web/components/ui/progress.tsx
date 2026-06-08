import * as ProgressPrimitive from '@radix-ui/react-progress';
import { cn } from '@/lib/utils';
export const Progress = ({ className, value, ...p }: React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root>) =>
  <ProgressPrimitive.Root className={cn('relative h-2 w-full overflow-hidden rounded-full bg-surface-2', className)} {...p}>
    <ProgressPrimitive.Indicator
      className="h-full bg-gradient-to-r from-vr-primary to-vr-accent transition-all duration-300 ease-vr"
      style={{ transform: `translateX(-${100 - (value ?? 0)}%)` }}
    />
  </ProgressPrimitive.Root>;
