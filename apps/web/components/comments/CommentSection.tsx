'use client';
// apps/web/components/comments/CommentSection.tsx
import { useState } from 'react';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { ThumbsUp, Reply, Trash2, Pin } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuthStore } from '@/store/auth.store';
import { api } from '@/lib/api';
import { formatTimeAgo, formatNumber, generateAvatarFallback } from '@/lib/utils';
import { useToast } from '@/components/ui/use-toast';
import type { Comment, ApiResponse, PaginationMeta } from '@vrstream/types';

interface CommentSectionProps {
  videoId: string;
  commentCount: number;
}

interface CommentsPage {
  comments: Comment[];
  meta: PaginationMeta;
}

export function CommentSection({ videoId, commentCount }: CommentSectionProps) {
  const { isAuthenticated, user } = useAuthStore();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sortBy, setSortBy] = useState<'newest' | 'top'>('top');

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useInfiniteQuery<CommentsPage>({
    queryKey: ['comments', videoId, sortBy],
    queryFn: async ({ pageParam }) => {
      const cursor = pageParam as string | undefined;
      const res = await api.get<CommentsPage>(
        `/videos/${videoId}/comments?sort=${sortBy}${cursor ? `&cursor=${cursor}` : ''}&limit=20`
      );
      return res.data ?? { comments: [], meta: {} };
    },
    initialPageParam: undefined,
    getNextPageParam: (lastPage) => lastPage.meta.nextCursor,
  });

  const submitComment = useMutation({
    mutationFn: (content: string) =>
      api.post<Comment>(`/videos/${videoId}/comments`, { content }),
    onSuccess: () => {
      setNewComment('');
      queryClient.invalidateQueries({ queryKey: ['comments', videoId] });
      toast({ title: 'Comment posted' });
    },
    onError: () => toast({ title: 'Failed to post comment', variant: 'destructive' }),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || isSubmitting) return;
    if (!isAuthenticated) {
      toast({ title: 'Sign in to comment' });
      return;
    }
    setIsSubmitting(true);
    await submitComment.mutateAsync(newComment.trim());
    setIsSubmitting(false);
  };

  const allComments = data?.pages.flatMap((p) => p.comments) ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-lg">
          {formatNumber(commentCount)} Comments
        </h2>
        <div className="flex items-center gap-1 bg-surface-1 rounded-lg p-1">
          {(['top', 'newest'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setSortBy(s)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-all ${
                sortBy === s
                  ? 'bg-vr-primary text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* New comment form */}
      {isAuthenticated && (
        <form onSubmit={handleSubmit} className="flex gap-3">
          <Avatar className="w-9 h-9 flex-shrink-0">
            <AvatarImage src={user?.avatarUrl ?? undefined} />
            <AvatarFallback className="bg-vr-primary text-white text-sm">
              {generateAvatarFallback(user?.displayName ?? user?.username ?? 'U')}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-2">
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Share your thoughts on this VR experience…"
              rows={3}
              maxLength={5000}
              className="w-full bg-surface-1 border border-surface-2 focus:border-vr-accent rounded-xl px-4 py-3 text-sm text-zinc-200 placeholder:text-zinc-500 resize-none focus:outline-none transition-colors"
            />
            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-600">{newComment.length}/5000</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setNewComment('')}
                  className="px-4 py-1.5 text-sm text-zinc-400 hover:text-zinc-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newComment.trim() || isSubmitting}
                  className="px-4 py-1.5 rounded-lg bg-vr-primary text-white text-sm font-medium hover:bg-vr-secondary transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'Posting…' : 'Post'}
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Comments list */}
      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex gap-3">
              <div className="w-9 h-9 rounded-full thumbnail-skeleton flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 thumbnail-skeleton rounded w-32" />
                <div className="h-3 thumbnail-skeleton rounded w-full" />
                <div className="h-3 thumbnail-skeleton rounded w-3/4" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-1">
          <AnimatePresence>
            {allComments.map((comment) => (
              <CommentItem
                key={comment.id}
                comment={comment}
                videoId={videoId}
                currentUserId={user?.id}
                isAuthenticated={isAuthenticated}
              />
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Load more */}
      {hasNextPage && (
        <button
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
          className="w-full py-2.5 text-sm text-vr-accent hover:text-vr-accent/80 font-medium border border-vr-accent/20 rounded-xl hover:bg-vr-primary/5 transition-colors disabled:opacity-50"
        >
          {isFetchingNextPage ? 'Loading…' : 'Load more comments'}
        </button>
      )}
    </div>
  );
}

function CommentItem({
  comment, videoId, currentUserId, isAuthenticated,
}: {
  comment: Comment;
  videoId: string;
  currentUserId?: string;
  isAuthenticated: boolean;
}) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [showReplies, setShowReplies] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [isLiked, setIsLiked] = useState(comment.isLikedByMe ?? false);
  const [likeCount, setLikeCount] = useState(comment.likeCount);

  const likeMutation = useMutation({
    mutationFn: () =>
      isLiked
        ? api.delete(`/comments/${comment.id}/like`)
        : api.post(`/comments/${comment.id}/like`),
    onMutate: () => {
      setIsLiked((p) => !p);
      setLikeCount((p) => (isLiked ? p - 1 : p + 1));
    },
  });

  const replyMutation = useMutation({
    mutationFn: (content: string) =>
      api.post(`/videos/${videoId}/comments`, { content, parentId: comment.id }),
    onSuccess: () => {
      setReplyText('');
      setShowReplyForm(false);
      queryClient.invalidateQueries({ queryKey: ['comments', videoId] });
    },
    onError: () => toast({ title: 'Failed to post reply', variant: 'destructive' }),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/comments/${comment.id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['comments', videoId] }),
  });

  return (
    <motion.div
      className="flex gap-3 py-3 group"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Avatar className="w-9 h-9 flex-shrink-0">
        <AvatarImage src={comment.user?.avatarUrl ?? undefined} />
        <AvatarFallback className="bg-surface-2 text-zinc-400 text-xs">
          {generateAvatarFallback(comment.user?.displayName ?? comment.user?.username ?? 'U')}
        </AvatarFallback>
      </Avatar>

      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-semibold text-zinc-200 hover:text-vr-accent cursor-pointer transition-colors">
            {comment.user?.displayName ?? comment.user?.username}
          </span>
          {comment.isPinned && (
            <span className="flex items-center gap-1 text-xs text-vr-accent">
              <Pin size={10} /> Pinned
            </span>
          )}
          <span className="text-xs text-zinc-600">{formatTimeAgo(comment.createdAt)}</span>
        </div>

        <p className="text-sm text-zinc-300 mt-1 leading-relaxed whitespace-pre-wrap">
          {comment.content}
        </p>

        {/* Actions */}
        <div className="flex items-center gap-3 mt-2">
          <button
            onClick={() => isAuthenticated && likeMutation.mutate()}
            className={`flex items-center gap-1.5 text-xs transition-colors ${
              isLiked ? 'text-vr-accent' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <ThumbsUp size={13} className={isLiked ? 'fill-vr-accent' : ''} />
            {likeCount > 0 && formatNumber(likeCount)}
          </button>

          {isAuthenticated && (
            <button
              onClick={() => setShowReplyForm((p) => !p)}
              className="flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              <Reply size={13} /> Reply
            </button>
          )}

          {currentUserId === comment.userId && (
            <button
              onClick={() => deleteMutation.mutate()}
              className="flex items-center gap-1.5 text-xs text-red-500/70 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
            >
              <Trash2 size={13} /> Delete
            </button>
          )}
        </div>

        {/* Reply form */}
        {showReplyForm && (
          <div className="mt-3 flex gap-2">
            <textarea
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Write a reply…"
              rows={2}
              className="flex-1 bg-surface-1 border border-surface-2 focus:border-vr-accent rounded-lg px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-500 resize-none focus:outline-none transition-colors"
            />
            <div className="flex flex-col gap-1">
              <button
                onClick={() => replyText.trim() && replyMutation.mutate(replyText.trim())}
                disabled={!replyText.trim()}
                className="px-3 py-1 rounded bg-vr-primary text-white text-xs hover:bg-vr-secondary transition-colors disabled:opacity-40"
              >
                Reply
              </button>
              <button
                onClick={() => { setShowReplyForm(false); setReplyText(''); }}
                className="px-3 py-1 rounded bg-surface-2 text-zinc-400 text-xs hover:bg-surface-3 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Show replies */}
        {(comment.replyCount ?? 0) > 0 && (
          <button
            onClick={() => setShowReplies((p) => !p)}
            className="mt-2 text-xs text-vr-accent hover:text-vr-accent/80 font-medium flex items-center gap-1 transition-colors"
          >
            {showReplies ? '▲' : '▼'} {comment.replyCount} {comment.replyCount === 1 ? 'reply' : 'replies'}
          </button>
        )}
      </div>
    </motion.div>
  );
}
