'use client';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogPortal = DialogPrimitive.Portal;
export const DialogClose = DialogPrimitive.Close;
export const DialogOverlay = ({ className, ...p }: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>) =>
  <DialogPrimitive.Overlay className={cn('fixed inset-0 z-50 bg-black/80 backdrop-blur-sm animate-in fade-in-0', className)} {...p} />;
export const DialogContent = ({ className, children, ...p }: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>) =>
  <DialogPortal>
    <DialogOverlay />
    <DialogPrimitive.Content className={cn('fixed left-1/2 top-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-surface-2 bg-surface-1 p-6 shadow-2xl animate-in fade-in-0 zoom-in-95', className)} {...p}>
      {children}
      <DialogClose className="absolute right-4 top-4 rounded-lg p-1 text-zinc-400 hover:text-zinc-200 hover:bg-surface-2 transition-colors">
        <X size={16} />
      </DialogClose>
    </DialogPrimitive.Content>
  </DialogPortal>;
export const DialogHeader = ({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) =>
  <div className={cn('flex flex-col gap-1.5 mb-4', className)} {...p} />;
export const DialogTitle = ({ className, ...p }: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>) =>
  <DialogPrimitive.Title className={cn('text-lg font-semibold text-zinc-100', className)} {...p} />;
export const DialogDescription = ({ className, ...p }: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>) =>
  <DialogPrimitive.Description className={cn('text-sm text-zinc-400', className)} {...p} />;
