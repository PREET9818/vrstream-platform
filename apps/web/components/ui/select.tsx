'use client';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
export const Select = SelectPrimitive.Root;
export const SelectValue = SelectPrimitive.Value;
export const SelectTrigger = ({ className, children, ...p }: React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>) =>
  <SelectPrimitive.Trigger className={cn('flex h-10 w-full items-center justify-between rounded-xl border border-surface-2 bg-surface-1 px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-vr-accent disabled:opacity-50', className)} {...p}>
    {children}<SelectPrimitive.Icon asChild><ChevronDown size={16} className="text-zinc-500" /></SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>;
export const SelectContent = ({ className, children, ...p }: React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>) =>
  <SelectPrimitive.Portal>
    <SelectPrimitive.Content className={cn('relative z-50 min-w-[8rem] overflow-hidden rounded-xl border border-surface-2 bg-surface-1 shadow-lg animate-in fade-in-0 zoom-in-95', className)} {...p}>
      <SelectPrimitive.Viewport className="p-1">{children}</SelectPrimitive.Viewport>
    </SelectPrimitive.Content>
  </SelectPrimitive.Portal>;
export const SelectItem = ({ className, children, ...p }: React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>) =>
  <SelectPrimitive.Item className={cn('relative flex cursor-pointer select-none items-center rounded-lg py-2 pl-8 pr-3 text-sm text-zinc-200 outline-none hover:bg-surface-2 focus:bg-surface-2', className)} {...p}>
    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
      <SelectPrimitive.ItemIndicator><Check size={12} /></SelectPrimitive.ItemIndicator>
    </span>
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>;
