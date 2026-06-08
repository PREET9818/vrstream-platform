'use client';
import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { _registerToastSetter } from './use-toast';
import { cn } from '@/lib/utils';
interface Toast { id: string; title: string; description?: string; variant?: 'default' | 'destructive'; }
export function Toaster() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  useEffect(() => {
    _registerToastSetter((t) => {
      setToasts((p) => [...p.slice(-4), t]);
      setTimeout(() => setToasts((p) => p.filter((x) => x.id !== t.id)), 4000);
    });
  }, []);
  return (
    <div className="fixed bottom-20 right-4 z-[9999] flex flex-col gap-2 w-80">
      {toasts.map((t) => (
        <div key={t.id} className={cn('flex items-start gap-3 p-4 rounded-xl border shadow-lg backdrop-blur-sm animate-in slide-in-from-right',
          t.variant === 'destructive' ? 'bg-red-950/90 border-red-800 text-red-100' : 'bg-surface-1/95 border-surface-2 text-zinc-100')}>
          <div className="flex-1">
            <p className="text-sm font-semibold">{t.title}</p>
            {t.description && <p className="text-xs text-zinc-400 mt-0.5">{t.description}</p>}
          </div>
          <button onClick={() => setToasts((p) => p.filter((x) => x.id !== t.id))} className="text-zinc-500 hover:text-zinc-300">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
