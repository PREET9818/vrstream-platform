'use client';
import { useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '@/lib/api';
import { formatNumber, formatTimeAgo } from '@/lib/utils';
import type { FeedResponse } from '@vrstream/types';

export function TrendingCarousel() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { data } = useQuery({
    queryKey: ['feed', 'trending'],
    queryFn: async () => {
      const res = await api.get<FeedResponse>('/feed/trending?limit=10');
      return res.data;
    },
  });

  const scroll = (dir: 'left' | 'right') => {
    scrollRef.current?.scrollBy({ left: dir === 'left' ? -300 : 300, behavior: 'smooth' });
  };

  const videos = data?.videos ?? [];

  return (
    <div className="relative group">
      <button onClick={() => scroll('left')}
        className="absolute -left-4 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-surface-1 border border-surface-2 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-surface-2">
        <ChevronLeft size={16} className="text-zinc-300" />
      </button>
      <div ref={scrollRef} className="flex gap-4 overflow-x-auto scrollbar-hide pb-2" style={{ scrollSnapType: 'x mandatory' }}>
        {videos.length === 0 ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex-shrink-0 w-72 aspect-video thumbnail-skeleton rounded-xl" style={{ scrollSnapAlign: 'start' }} />
          ))
        ) : (
          videos.map((video) => (
            <Link key={video.id} href={`/watch/${video.id}`}
              className="flex-shrink-0 w-72 relative rounded-xl overflow-hidden group/card" style={{ scrollSnapAlign: 'start' }}>
              <div className="aspect-video bg-surface-2 relative">
                {video.thumbnailUrl && (
                  <Image src={video.thumbnailUrl} alt={video.title} fill className="object-cover group-hover/card:scale-105 transition-transform duration-500" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded text-xs font-display font-bold text-vr-neon border border-vr-neon/40 bg-black/60">360°</div>
              </div>
              <div className="absolute bottom-0 left-0 right-0 p-3">
                <p className="text-sm font-semibold text-white line-clamp-2 leading-snug">{video.title}</p>
                <p className="text-xs text-zinc-400 mt-1">{formatNumber(Number(video.viewCount))} views · {formatTimeAgo(video.publishedAt ?? video.createdAt)}</p>
              </div>
            </Link>
          ))
        )}
      </div>
      <button onClick={() => scroll('right')}
        className="absolute -right-4 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-surface-1 border border-surface-2 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-surface-2">
        <ChevronRight size={16} className="text-zinc-300" />
      </button>
    </div>
  );
}
