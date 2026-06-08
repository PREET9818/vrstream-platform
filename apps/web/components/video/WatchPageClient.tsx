'use client';
// apps/web/components/video/WatchPageClient.tsx
import { useState, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ThumbsUp, Share2, BookmarkPlus, Flag, Bell, BellOff,
  Eye, Clock, ChevronDown, ChevronUp, Users
} from 'lucide-react';
import { VRPlayer } from '@/components/vr/VRPlayer';
import { CommentSection } from '@/components/comments/CommentSection';
import { VideoCard } from '@/components/video/VideoCard';
import { VRRoomInvite } from '@/components/vr/VRRoomInvite';
import { useAuthStore } from '@/store/auth.store';
import { api } from '@/lib/api';
import { formatNumber, formatTimeAgo, generateAvatarFallback } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from '@/components/ui/use-toast';
import type { VideoWithChannel, VideoStreamInfo, FeedResponse } from '@vrstream/types';

interface WatchPageClientProps {
  video: VideoWithChannel;
  streamInfo: VideoStreamInfo;
}

export function WatchPageClient({ video, streamInfo }: WatchPageClientProps) {
  const { isAuthenticated, user } = useAuthStore();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isDescExpanded, setIsDescExpanded] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(video.likeCount);
  const [showShareModal, setShowShareModal] = useState(false);

  // Related videos
  const { data: related } = useQuery({
    queryKey: ['related', video.id],
    queryFn: async () => {
      const res = await api.get<FeedResponse>(`/videos/${video.id}/related?limit=20`);
      return res.data;
    },
  });

  // Record view
  useMutation({
    mutationFn: () => api.post(`/videos/${video.id}/view`, { videoId: video.id }),
    onSuccess: () => {},
  });

  const likeMutation = useMutation({
    mutationFn: async () => {
      if (isLiked) {
        return api.delete(`/videos/${video.id}/like`);
      }
      return api.post(`/videos/${video.id}/like`);
    },
    onMutate: () => {
      setIsLiked((p) => !p);
      setLikeCount((p) => (isLiked ? p - 1 : p + 1));
    },
    onError: () => {
      setIsLiked((p) => !p);
      setLikeCount((p) => (isLiked ? p + 1 : p - 1));
      toast({ title: 'Error', description: 'Could not update like', variant: 'destructive' });
    },
  });

  const subscribeMutation = useMutation({
    mutationFn: async () => {
      if (isSubscribed) {
        return api.delete(`/channels/${video.channelId}/subscribe`);
      }
      return api.post(`/channels/${video.channelId}/subscribe`);
    },
    onMutate: () => setIsSubscribed((p) => !p),
    onError: () => setIsSubscribed((p) => !p),
  });

  const handleProgress = useCallback(
    (seconds: number) => {
      if (isAuthenticated) {
        api.post('/history', {
          videoId: video.id,
          watchedSeconds: seconds,
          completed: seconds >= (video.durationSeconds ?? 0) * 0.9,
        }).catch(() => {});
      }
    },
    [video.id, video.durationSeconds, isAuthenticated]
  );

  const handleShare = () => {
    const url = `${window.location.origin}/watch/${video.id}`;
    if (navigator.share) {
      navigator.share({ title: video.title, url });
    } else {
      navigator.clipboard.writeText(url);
      toast({ title: 'Link copied!', description: 'Video URL copied to clipboard.' });
    }
  };

  const handleSaveWatchLater = async () => {
    if (!isAuthenticated) {
      toast({ title: 'Sign in required', description: 'Please sign in to save videos.' });
      return;
    }
    const res = await api.post(`/watch-later/${video.id}`);
    if (res.success) {
      toast({ title: 'Saved', description: 'Added to Watch Later.' });
    }
  };

  return (
    <div className="max-w-screen-2xl mx-auto px-4 py-4">
      <div className="flex flex-col xl:flex-row gap-6">

        {/* ── Left: Player + Info ─────────────────────────────── */}
        <div className="flex-1 min-w-0 space-y-4">

          {/* VR Player */}
          <div className="rounded-xl overflow-hidden shadow-2xl">
            <VRPlayer
              videoId={video.id}
              streamInfo={streamInfo}
              onProgress={handleProgress}
            />
          </div>

          {/* Title */}
          <div>
            <h1 className="text-xl font-bold leading-snug text-zinc-100">{video.title}</h1>

            {/* Stats row */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-sm text-zinc-500">
              <span className="flex items-center gap-1.5">
                <Eye size={14} /> {formatNumber(Number(video.viewCount))} views
              </span>
              <span className="flex items-center gap-1.5">
                <Clock size={14} /> {formatTimeAgo(video.publishedAt ?? video.createdAt)}
              </span>
              {/* VR type badge */}
              <span className="px-2 py-0.5 rounded-full bg-vr-primary/20 text-vr-accent text-xs font-display font-bold border border-vr-primary/30 uppercase tracking-wider">
                {video.vrType.replace('_', ' ')}
              </span>
              {video.isStereo && (
                <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-xs font-mono border border-blue-500/30">
                  STEREO 3D
                </span>
              )}
            </div>
          </div>

          {/* Action bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-y border-surface-2">
            <div className="flex items-center gap-2">
              {/* Like */}
              <button
                onClick={() => isAuthenticated ? likeMutation.mutate() : toast({ title: 'Sign in to like' })}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  isLiked
                    ? 'bg-vr-primary text-white shadow-vr-glow-sm'
                    : 'bg-surface-2 text-zinc-300 hover:bg-surface-3'
                }`}
              >
                <ThumbsUp size={15} className={isLiked ? 'fill-white' : ''} />
                {formatNumber(likeCount)}
              </button>

              {/* Share */}
              <button
                onClick={handleShare}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-surface-2 text-zinc-300 hover:bg-surface-3 text-sm font-medium transition-colors"
              >
                <Share2 size={15} />
                Share
              </button>

              {/* Save */}
              <button
                onClick={handleSaveWatchLater}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-surface-2 text-zinc-300 hover:bg-surface-3 text-sm font-medium transition-colors"
              >
                <BookmarkPlus size={15} />
                Save
              </button>
            </div>

            {/* Report */}
            <button className="p-2 rounded-full hover:bg-surface-2 transition-colors text-zinc-500 hover:text-zinc-300">
              <Flag size={16} />
            </button>
          </div>

          {/* Channel info */}
          <div className="flex items-center justify-between">
            <Link href={`/channel/${video.channel.id}`} className="flex items-center gap-3 group">
              <Avatar className="w-11 h-11 ring-2 ring-transparent group-hover:ring-vr-accent/40 transition-all">
                <AvatarImage src={video.channel.avatarUrl ?? undefined} />
                <AvatarFallback className="bg-vr-primary text-white font-bold">
                  {generateAvatarFallback(video.channel.name)}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-semibold text-sm group-hover:text-vr-accent transition-colors">
                  {video.channel.name}
                  {video.channel.isVerified && (
                    <span className="ml-1 text-vr-accent text-xs">✓</span>
                  )}
                </p>
                <p className="text-xs text-zinc-500">
                  {formatNumber(video.channel.subscriberCount)} subscribers
                </p>
              </div>
            </Link>

            {isAuthenticated && user?.id !== video.uploaderId && (
              <button
                onClick={() => subscribeMutation.mutate()}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-all ${
                  isSubscribed
                    ? 'bg-surface-2 text-zinc-300 hover:bg-surface-3'
                    : 'bg-vr-primary text-white hover:bg-vr-secondary shadow-vr-glow-sm'
                }`}
              >
                {isSubscribed ? (
                  <><BellOff size={15} /> Subscribed</>
                ) : (
                  <><Bell size={15} /> Subscribe</>
                )}
              </button>
            )}
          </div>

          {/* VR Room invite */}
          <VRRoomInvite videoId={video.id} videoTitle={video.title} />

          {/* Description */}
          <div className="bg-surface-1 rounded-xl p-4">
            <div className={`text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap ${!isDescExpanded ? 'line-clamp-3' : ''}`}>
              {video.description ?? 'No description provided.'}
            </div>
            {video.description && video.description.length > 200 && (
              <button
                className="mt-2 text-sm font-medium text-zinc-400 hover:text-zinc-200 flex items-center gap-1 transition-colors"
                onClick={() => setIsDescExpanded((p) => !p)}
              >
                {isDescExpanded ? (
                  <><ChevronUp size={14} /> Show less</>
                ) : (
                  <><ChevronDown size={14} /> Show more</>
                )}
              </button>
            )}

            {/* Tags */}
            {video.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {video.tags.map((tag) => (
                  <Link key={tag} href={`/search?q=${encodeURIComponent(tag)}`}>
                    <span className="px-2.5 py-1 rounded-full bg-surface-2 text-zinc-400 hover:text-vr-accent hover:bg-vr-primary/10 text-xs transition-colors border border-surface-3 hover:border-vr-primary/30">
                      #{tag}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Comments */}
          <CommentSection videoId={video.id} commentCount={video.commentCount} />
        </div>

        {/* ── Right: Related videos ──────────────────────────── */}
        <aside className="xl:w-96 flex-shrink-0 space-y-3">
          <h2 className="font-display text-sm font-semibold tracking-wider text-zinc-400 uppercase">
            Related VR Content
          </h2>
          {related?.videos.map((v) => (
            <VideoCard key={v.id} video={v} layout="list" />
          ))}
          {!related && (
            Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex gap-3">
                <div className="w-40 aspect-video thumbnail-skeleton rounded-lg flex-shrink-0" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-4 thumbnail-skeleton rounded" />
                  <div className="h-3 thumbnail-skeleton rounded w-3/4" />
                </div>
              </div>
            ))
          )}
        </aside>
      </div>
    </div>
  );
}
