import { useState, useCallback } from 'react';
interface Toast { id: string; title: string; description?: string; variant?: 'default' | 'destructive'; }
let externalSetToast: ((t: Toast) => void) | null = null;
export function useToast() {
  const toast = useCallback((t: Omit<Toast, 'id'>) => {
    if (externalSetToast) externalSetToast({ ...t, id: crypto.randomUUID() });
  }, []);
  return { toast };
}
export function _registerToastSetter(fn: (t: Toast) => void) { externalSetToast = fn; }
