'use client';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { cn } from '@/lib/utils';
export const Tabs = TabsPrimitive.Root;
export const TabsList = ({ className, ...p }: React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>) =>
  <TabsPrimitive.List className={cn('inline-flex items-center gap-1 rounded-xl bg-surface-1 p-1 border border-surface-2', className)} {...p} />;
export const TabsTrigger = ({ className, ...p }: React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>) =>
  <TabsPrimitive.Trigger className={cn('px-4 py-2 text-sm font-medium rounded-lg transition-all text-zinc-400 hover:text-zinc-200 data-[state=active]:bg-vr-primary data-[state=active]:text-white data-[state=active]:shadow-vr-glow-sm', className)} {...p} />;
export const TabsContent = ({ className, ...p }: React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>) =>
  <TabsPrimitive.Content className={cn('mt-4 focus-visible:outline-none', className)} {...p} />;
