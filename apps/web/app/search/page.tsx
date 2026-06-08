"use client";
import { useSearchParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Suspense } from 'react';
import { Search } from 'lucide-react';
import { VideoCard } from '@/components/video/VideoCard';
import { api } from '@/lib/api';
import type { SearchResult } from '@vrstream/types';
function Results() {
  const sp = useSearchParams();
  const q = sp.get('q') ?? '';
  const { data, isLoading } = useQuery({ queryKey: ['search', q], queryFn: async () => { const r = await api.get<SearchResult>(`/search?q=${encodeURIComponent(q)}&limit=24`); return r.data; }, enabled: !!q });
  if (!q) return <div className="text-center py-24"><Search size={48} className="mx-auto text-zinc-700 mb-4"/><p className="text-zinc-500">Search for VR experiences</p></div>;
  if (isLoading) return <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">{Array.from({length:8}).map((_,i)=><div key={i}><div className="aspect-video thumbnail-skeleton rounded-xl mb-3"/><div className="h-4 thumbnail-skeleton rounded w-3/4"/></div>)}</div>;
  const videos = data?.videos ?? [];
  const channels = data?.channels ?? [];
  if (!videos.length && !channels.length) return <div className="text-center py-24"><p className="text-zinc-400 text-lg font-semibold mb-2">No results for "{q}"</p><p className="text-zinc-600 text-sm">Try different keywords</p></div>;
  return (
    <div className="space-y-8">
      <p className="text-sm text-zinc-500">About <span className="text-zinc-300 font-medium">{data?.totalResults ?? 0}</span> results for "<span className="text-vr-accent">{q}</span>"</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">{videos.map(v => <VideoCard key={v.id} video={v} />)}</div>
      {channels.length > 0 && (<div><h2 className="font-display text-sm font-bold tracking-widest text-zinc-400 uppercase mb-4">Channels</h2><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{channels.map(ch=><a key={ch.id} href={`/channel/${ch.id}`} className="vr-card p-4 flex items-center gap-3"><div className="w-12 h-12 rounded-full bg-vr-primary/20 flex items-center justify-center text-vr-accent font-bold text-lg">{ch.name[0]}</div><div><p className="font-semibold text-sm">{ch.name}</p><p className="text-xs text-zinc-500">@{ch.handle}</p></div></a>)}</div></div>)}
    </div>
  );
}
export default function SearchPage() {
  return <div className="px-6 py-6 pb-24"><h1 className="font-display text-xl font-bold tracking-wider mb-6">Search Results</h1><Suspense><Results /></Suspense></div>;
}
