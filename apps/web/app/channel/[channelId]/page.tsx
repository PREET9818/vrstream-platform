import { notFound } from 'next/navigation';
import Image from 'next/image';
import { Bell } from 'lucide-react';
import { VideoCard } from '@/components/video/VideoCard';
import { api } from '@/lib/api';
import { formatNumber } from '@/lib/utils';
import type { ChannelWithOwner, FeedResponse } from '@vrstream/types';
interface Props { params: { channelId: string } }
export async function generateMetadata({ params }: Props) {
  const res = await api.get<ChannelWithOwner>(`/channels/${params.channelId}`);
  if (!res.success || !res.data) return { title: 'Channel Not Found | VRStream' };
  return { title: `${res.data.name} | VRStream`, description: res.data.description ?? '' };
}
export default async function ChannelPage({ params }: Props) {
  const [chRes, vidsRes] = await Promise.all([
    api.get<ChannelWithOwner>(`/channels/${params.channelId}`),
    api.get<FeedResponse>(`/channels/${params.channelId}/videos?limit=24`),
  ]);
  if (!chRes.success || !chRes.data) notFound();
  const ch = chRes.data;
  const videos = vidsRes.data?.videos ?? [];
  return (
    <div className="pb-24">
      <div className={`h-40 ${ch.bannerUrl ? '' : 'bg-gradient-to-r from-vr-primary/30 to-vr-secondary/30'} relative`}>
        {ch.bannerUrl && <Image src={ch.bannerUrl} alt="" fill className="object-cover" />}
      </div>
      <div className="px-6">
        <div className="flex items-end gap-4 -mt-10 mb-6">
          <div className="w-24 h-24 rounded-2xl bg-surface-1 border-4 border-surface-0 overflow-hidden flex-shrink-0 flex items-center justify-center text-3xl font-bold text-vr-accent vr-glow-border">
            {ch.avatarUrl ? <Image src={ch.avatarUrl} alt={ch.name} width={96} height={96} className="object-cover" /> : ch.name[0]}
          </div>
          <div className="flex-1 min-w-0 pb-2">
            <h1 className="font-display text-2xl font-bold">{ch.name}{ch.isVerified && <span className="ml-2 text-vr-accent">✓</span>}</h1>
            <p className="text-zinc-500 text-sm">@{ch.handle} · {formatNumber(ch.subscriberCount)} subscribers · {ch.videoCount} videos</p>
          </div>
          <button className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-vr-primary hover:bg-vr-secondary text-white text-sm font-semibold transition-colors shadow-vr-glow-sm flex-shrink-0">
            <Bell size={15} />Subscribe
          </button>
        </div>
        {ch.description && <p className="text-zinc-400 text-sm mb-8 max-w-2xl">{ch.description}</p>}
        <h2 className="font-display text-sm font-bold tracking-widest text-zinc-400 uppercase mb-4">Videos</h2>
        {videos.length === 0 ? (
          <p className="text-zinc-500 py-12 text-center">No videos yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {videos.map(v => <VideoCard key={v.id} video={v} showChannel={false} />)}
          </div>
        )}
      </div>
    </div>
  );
}
