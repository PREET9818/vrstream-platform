import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import type { Metadata } from 'next';
import { WatchPageClient } from '@/components/video/WatchPageClient';
import { api } from '@/lib/api';
import type { VideoWithChannel, VideoStreamInfo } from '@vrstream/types';
interface Props { params: { videoId: string } }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const res = await api.get<VideoWithChannel>(`/videos/${params.videoId}`);
  if (!res.success || !res.data) return { title: 'Video Not Found | VRStream' };
  return { title: `${res.data.title} | VRStream`, description: res.data.description ?? 'Watch this VR experience on VRStream', openGraph: { images: res.data.thumbnailUrl ? [{ url: res.data.thumbnailUrl }] : [] } };
}
export default async function WatchPage({ params }: Props) {
  const [videoRes, streamRes] = await Promise.all([api.get<VideoWithChannel>(`/videos/${params.videoId}`), api.get<VideoStreamInfo>(`/videos/${params.videoId}/stream`)]);
  if (!videoRes.success || !videoRes.data) notFound();
  if (!streamRes.success || !streamRes.data) notFound();
  return (
    <div className="min-h-screen bg-surface-0">
      <Suspense fallback={<div className="aspect-video thumbnail-skeleton" />}>
        <WatchPageClient video={videoRes.data} streamInfo={streamRes.data} />
      </Suspense>
    </div>
  );
}
