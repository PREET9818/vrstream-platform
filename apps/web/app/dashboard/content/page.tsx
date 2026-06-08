"use client";
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Upload, Edit2, Trash2, Eye, BarChart3 } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { formatNumber, formatTimeAgo } from '@/lib/utils';
import type { FeedResponse } from '@vrstream/types';
const SC: Record<string,string> = { active:'text-green-400 bg-green-400/10', processing:'text-yellow-400 bg-yellow-400/10', moderation_review:'text-blue-400 bg-blue-400/10', rejected:'text-red-400 bg-red-400/10', private:'text-zinc-400 bg-zinc-400/10', uploading:'text-orange-400 bg-orange-400/10' };
export default function ContentPage() {
  const { user } = useAuthStore();
  const { data, isLoading } = useQuery({ queryKey: ['my-videos'], queryFn: async () => { const r = await api.get<FeedResponse>(`/videos?uploaderId=${user?.id}&limit=50`); return r.data?.videos ?? []; }, enabled: !!user });
  return (
    <div className="px-6 py-8 pb-24 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8"><h1 className="font-display text-2xl font-bold flex items-center gap-3"><BarChart3 size={24} className="text-vr-accent"/>Creator Studio</h1><Link href="/upload"><button className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-vr-primary hover:bg-vr-secondary text-white text-sm font-semibold transition-colors shadow-vr-glow-sm"><Upload size={16}/>Upload VR</button></Link></div>
      {isLoading ? <div className="space-y-3">{Array.from({length:4}).map((_,i)=><div key={i} className="h-20 thumbnail-skeleton rounded-xl"/>)}</div>
      : !data?.length ? <div className="text-center py-24"><Upload size={48} className="mx-auto text-zinc-700 mb-4"/><p className="text-zinc-400 font-semibold mb-2">No videos yet</p><Link href="/upload"><button className="vr-button mt-4">Upload Now</button></Link></div>
      : <div className="vr-card overflow-hidden"><table className="w-full"><thead><tr className="border-b border-surface-2"><th className="text-left px-4 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-wider">Video</th><th className="text-left px-4 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-wider">Status</th><th className="text-left px-4 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-wider">Views</th><th className="text-left px-4 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-wider">Date</th><th className="text-right px-4 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-wider">Actions</th></tr></thead><tbody className="divide-y divide-surface-2">{data.map(v=><tr key={v.id} className="hover:bg-surface-2/50"><td className="px-4 py-3"><div className="flex items-center gap-3">{v.thumbnailUrl&&<img src={v.thumbnailUrl} alt="" className="w-20 h-12 rounded-lg object-cover bg-surface-2"/>}<div className="min-w-0"><p className="text-sm font-medium text-zinc-200 truncate max-w-xs">{v.title}</p><p className="text-xs text-zinc-500 mt-0.5">{v.vrType?.replace('_',' ')}</p></div></div></td><td className="px-4 py-3"><span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${SC[v.status]??'text-zinc-400 bg-zinc-400/10'}`}>{v.status?.replace('_',' ')}</span></td><td className="px-4 py-3 text-sm text-zinc-400"><div className="flex items-center gap-1"><Eye size={13}/>{formatNumber(Number(v.viewCount))}</div></td><td className="px-4 py-3 text-sm text-zinc-500">{formatTimeAgo(v.publishedAt??v.createdAt)}</td><td className="px-4 py-3"><div className="flex items-center justify-end gap-1"><Link href={`/watch/${v.id}`}><button className="p-1.5 rounded-lg hover:bg-surface-3 text-zinc-400 hover:text-zinc-200"><Eye size={15}/></button></Link><button className="p-1.5 rounded-lg hover:bg-surface-3 text-zinc-400 hover:text-zinc-200"><Edit2 size={15}/></button><button className="p-1.5 rounded-lg hover:bg-red-500/10 text-zinc-400 hover:text-red-400"><Trash2 size={15}/></button></div></td></tr>)}</tbody></table></div>}
    </div>
  );
}
