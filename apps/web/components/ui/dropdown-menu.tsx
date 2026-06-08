'use client';
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import { cn } from '@/lib/utils';
export const DropdownMenu = DropdownMenuPrimitive.Root;
export const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;
export const DropdownMenuGroup = DropdownMenuPrimitive.Group;
export const DropdownMenuSub = DropdownMenuPrimitive.Sub;
export const DropdownMenuRadioGroup = DropdownMenuPrimitive.RadioGroup;
export const DropdownMenuPortal = DropdownMenuPrimitive.Portal;
export const DropdownMenuContent = ({ className, sideOffset = 4, ...p }: React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content>) =>
  <DropdownMenuPrimitive.Portal>
    <DropdownMenuPrimitive.Content sideOffset={sideOffset} className={cn('z-50 min-w-[8rem] overflow-hidden rounded-xl border border-surface-2 bg-surface-1 p-1 shadow-lg animate-in fade-in-0 zoom-in-95', className)} {...p} />
  </DropdownMenuPrimitive.Portal>;
export const DropdownMenuItem = ({ className, inset, ...p }: React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> & { inset?: boolean }) =>
  <DropdownMenuPrimitive.Item className={cn('relative flex cursor-pointer select-none items-center gap-2 rounded-lg px-3 py-2 text-sm text-zinc-200 outline-none transition-colors hover:bg-surface-2 hover:text-zinc-100 focus:bg-surface-2', inset && 'pl-8', className)} {...p} />;
export const DropdownMenuSeparator = ({ className, ...p }: React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>) =>
  <DropdownMenuPrimitive.Separator className={cn('-mx-1 my-1 h-px bg-surface-2', className)} {...p} />;
export const DropdownMenuLabel = ({ className, inset, ...p }: React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label> & { inset?: boolean }) =>
  <DropdownMenuPrimitive.Label className={cn('px-3 py-1.5 text-xs font-semibold text-zinc-500', inset && 'pl-8', className)} {...p} />;
