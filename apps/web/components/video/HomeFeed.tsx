'use client';
// apps/web/components/video/HomeFeed.tsx
import { useEffect, useRef, useCallback } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useInView } from 'react-intersection-observer';
import { VideoCard } from './VideoCard';
import { api } from '@/lib/api';
import type { FeedResponse } from '@vrstream/types';

export function HomeFeed() {
  const { ref: sentinelRef, inView } = useInView({ threshold: 0 });

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, isError } =
    useInfiniteQuery<FeedResponse>({
      queryKey: ['feed', 'home'],
      queryFn: async ({ pageParam }) => {
        const cursor = pageParam as string | undefined;
        const res = await api.get<FeedResponse>(
          `/feed/home?limit=24${cursor ? `&cursor=${cursor}` : ''}`
        );
        return res.data ?? { videos: [], meta: {} };
      },
      initialPageParam: undefined,
      getNextPageParam: (last) => last.meta.nextCursor,
    });

  useEffect(() => {
    if (inView && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [inView, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const allVideos = data?.pages.flatMap((p) => p.videos) ?? [];

  if (isError) {
    return (
      <div className="text-center py-16">
        <p className="text-zinc-500">Failed to load feed. Please refresh.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {Array.from({ length: 12 }).map((_, i) => <VideoCardSkeleton key={i} />)}
      </div>
    );
  }

  if (allVideos.length === 0) {
    return (
      <div className="text-center py-24">
        <p className="text-5xl mb-4">🥽</p>
        <p className="text-zinc-300 font-semibold text-lg">No VR content yet</p>
        <p className="text-zinc-500 text-sm mt-2">Be the first to upload an immersive experience.</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {allVideos.map((video, i) => (
          <VideoCard key={video.id} video={video} priority={i < 4} />
        ))}
      </div>

      {/* Load-more sentinel */}
      <div ref={sentinelRef} className="py-8 flex justify-center">
        {isFetchingNextPage && (
          <div className="flex items-center gap-2 text-sm text-zinc-500">
            <span className="w-4 h-4 border-2 border-vr-accent border-t-transparent rounded-full animate-spin" />
            Loading more VR content…
          </div>
        )}
      </div>
    </>
  );
}

function VideoCardSkeleton() {
  return (
    <div className="space-y-3">
      <div className="aspect-video thumbnail-skeleton rounded-xl" />
      <div className="flex gap-3">
        <div className="w-9 h-9 rounded-full thumbnail-skeleton flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 thumbnail-skeleton rounded w-full" />
          <div className="h-3 thumbnail-skeleton rounded w-3/4" />
          <div className="h-3 thumbnail-skeleton rounded w-1/2" />
        </div>
      </div>
    </div>
  );
}
