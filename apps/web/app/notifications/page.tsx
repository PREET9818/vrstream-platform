"use client";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { formatTimeAgo } from '@/lib/utils';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import type { Notification } from '@vrstream/types';
export default function NotificationsPage() {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['notifications'], queryFn: async () => { const r = await api.get<{notifications: Notification[]}>(`/notifications?userId=${user?.id}`); return r.data?.notifications ?? []; }, enabled: !!user });
  const markAll = useMutation({ mutationFn: () => api.patch('/notifications/mark-all-read', { userId: user?.id }), onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }) });
  return (
    <div className="max-w-2xl mx-auto px-4 py-8 pb-24">
      <div className="flex items-center justify-between mb-6"><h1 className="font-display text-2xl font-bold flex items-center gap-3"><Bell size={24} className="text-vr-accent"/>Notifications</h1><button onClick={()=>markAll.mutate()} className="text-xs text-vr-accent flex items-center gap-1.5"><CheckCheck size={14}/>Mark all read</button></div>
      {isLoading ? <div className="space-y-3">{Array.from({length:5}).map((_,i)=><div key={i} className="h-16 thumbnail-skeleton rounded-xl"/>)}</div>
      : !data?.length ? <div className="text-center py-24"><Bell size={48} className="mx-auto text-zinc-700 mb-4"/><p className="text-zinc-500">No notifications yet</p></div>
      : <div className="space-y-2">{data.map(n=><a key={n.id} href={n.actionUrl??'#'} className={`block p-4 rounded-xl border transition-all hover:border-vr-accent/30 ${n.isRead?'bg-surface-1 border-surface-2':'bg-vr-primary/5 border-vr-primary/20'}`}><div className="flex items-start gap-3">{!n.isRead&&<div className="w-2 h-2 rounded-full bg-vr-accent mt-1.5 flex-shrink-0 animate-pulse"/>}<div><p className="text-sm font-semibold text-zinc-200">{n.title}</p>{n.body&&<p className="text-xs text-zinc-500 mt-0.5">{n.body}</p>}<p className="text-xs text-zinc-600 mt-1">{formatTimeAgo(n.createdAt)}</p></div></div></a>)}</div>}
    </div>
  );
}
