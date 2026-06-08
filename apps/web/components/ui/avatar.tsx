'use client';
import * as AvatarPrimitive from '@radix-ui/react-avatar';
import { cn } from '@/lib/utils';
export const Avatar = ({ className, ...p }: React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root>) =>
  <AvatarPrimitive.Root className={cn('relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full', className)} {...p} />;
export const AvatarImage = ({ className, ...p }: React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Image>) =>
  <AvatarPrimitive.Image className={cn('aspect-square h-full w-full', className)} {...p} />;
export const AvatarFallback = ({ className, ...p }: React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Fallback>) =>
  <AvatarPrimitive.Fallback className={cn('flex h-full w-full items-center justify-center rounded-full bg-zinc-800 text-zinc-200 text-sm font-semibold', className)} {...p} />;
