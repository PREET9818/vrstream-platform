// services/content-service/src/services/video.service.ts
import { prisma } from '../utils/prisma';
import { redis } from '../utils/redis';
import { logger } from '../utils/logger';
import { AppError } from '../utils/errors';
import { signCdnUrl } from '../utils/cdn';
import crypto from 'node:crypto';

const VIDEO_CACHE_TTL = 3600;
const VIEW_COUNT_FLUSH_INTERVAL = 300_000; // 5 min

export class VideoService {
  async list(params: {
    cursor?: string; limit: number; sort: 'new' | 'views' | 'likes';
    category?: string; channelId?: string; search?: string;
  }) {
    const { cursor, limit = 24, sort, category, channelId } = params;
    const orderBy = sort === 'views' ? { viewCount: 'desc' as const }
      : sort === 'likes' ? { likeCount: 'desc' as const }
      : { createdAt: 'desc' as const };

    const where: Record<string, unknown> = { status: 'active', visibility: 'public' };
    if (category) where.category = category;
    if (channelId) where.channelId = channelId;
    if (cursor) where.createdAt = { lt: new Date(Buffer.from(cursor, 'base64').toString()) };

    const videos = await prisma.video.findMany({
      where,
      orderBy,
      take: limit + 1,
      include: { channel: { select: { id: true, handle: true, name: true, avatarUrl: true, isVerified: true, subscriberCount: true } } },
    });

    const hasMore = videos.length > limit;
    const items = hasMore ? videos.slice(0, limit) : videos;
    const nextCursor = hasMore ? Buffer.from(items[items.length - 1].createdAt.toISOString()).toString('base64') : undefined;

    return { data: { videos: items.map(this.formatVideo), meta: { nextCursor, hasMore, limit } } };
  }

  async getById(id: string, requestingUserId?: string) {
    // Try cache first
    const cached = await redis.get(`video:meta:${id}`);
    if (cached) {
      const video = JSON.parse(cached);
      if (requestingUserId) {
        const isLiked = await prisma.like.findUnique({ where: { userId_videoId: { userId: requestingUserId, videoId: id } } });
        video.isLikedByMe = !!isLiked;
      }
      return video;
    }

    const video = await prisma.video.findUnique({
      where: { id },
      include: {
        channel: { select: { id: true, handle: true, name: true, avatarUrl: true, isVerified: true, subscriberCount: true } },
        captions: true,
        chapters: { orderBy: { startSeconds: 'asc' } },
      },
    });
    if (!video) return null;

    const formatted = this.formatVideo(video);
    // Cache for 1 hour
    await redis.setex(`video:meta:${id}`, VIDEO_CACHE_TTL, JSON.stringify(formatted));

    if (requestingUserId) {
      const isLiked = await prisma.like.findUnique({ where: { userId_videoId: { userId: requestingUserId, videoId: id } } });
      (formatted as Record<string, unknown>).isLikedByMe = !!isLiked;
    }

    return formatted;
  }

  async getStreamInfo(id: string) {
    const video = await prisma.video.findUnique({
      where: { id, status: 'active' },
      select: { id: true, hlsManifestUrl: true, dashManifestUrl: true, availableQualities: true, captions: true },
    });
    if (!video || !video.hlsManifestUrl) return null;

    const signedToken = signCdnUrl(video.id, 6 * 3600); // 6 hour signed token
    const expiresAt = new Date(Date.now() + 6 * 3600 * 1000).toISOString();

    return {
      hlsManifestUrl: video.hlsManifestUrl,
      dashManifestUrl: video.dashManifestUrl,
      signedToken,
      expiresAt,
      availableQualities: video.availableQualities,
      captions: video.captions,
      drmRequired: false, // set based on content license
    };
  }

  async update(id: string, userId: string, data: Partial<{ title: string; description: string; category: string; tags: string[]; visibility: string; ageRestricted: boolean }>) {
    const video = await prisma.video.findUnique({ where: { id }, select: { uploaderId: true, channelId: true } });
    if (!video) throw new AppError('VIDEO_NOT_FOUND', 'Video not found', 404);
    if (video.uploaderId !== userId) throw new AppError('FORBIDDEN', 'Not your video', 403);

    const updated = await prisma.video.update({
      where: { id },
      data: {
        title: data.title,
        description: data.description,
        category: data.category,
        tags: data.tags,
        visibility: data.visibility as never,
        ageRestricted: data.ageRestricted,
        updatedAt: new Date(),
      },
      include: { channel: { select: { id: true, handle: true, name: true, avatarUrl: true, isVerified: true, subscriberCount: true } } },
    });

    // Invalidate cache
    await redis.del(`video:meta:${id}`);
    return this.formatVideo(updated);
  }

  async delete(id: string, userId: string) {
    const video = await prisma.video.findUnique({ where: { id }, select: { uploaderId: true } });
    if (!video) throw new AppError('VIDEO_NOT_FOUND', 'Video not found', 404);
    if (video.uploaderId !== userId) throw new AppError('FORBIDDEN', 'Not your video', 403);

    await prisma.video.update({ where: { id }, data: { status: 'deleted' } });
    await redis.del(`video:meta:${id}`);
  }

  async recordView(videoId: string, userId?: string, meta: { watchedSeconds?: number; headsetType?: string; vrSessionId?: string } = {}) {
    // Increment view counter in Redis (flush to DB every 5 min via worker)
    await redis.incr(`video:views:${videoId}`);

    // Record watch history if logged in
    if (userId) {
      await prisma.watchHistory.upsert({
        where: { userId_videoId: { userId, videoId } },
        update: { watchedSeconds: meta.watchedSeconds ?? 0, lastWatchedAt: new Date(), headsetType: meta.headsetType, vrSessionId: meta.vrSessionId },
        create: { userId, videoId, watchedSeconds: meta.watchedSeconds ?? 0, headsetType: meta.headsetType, vrSessionId: meta.vrSessionId },
      });
    }
  }

  async like(videoId: string, userId: string) {
    await prisma.$transaction([
      prisma.like.upsert({
        where: { userId_videoId: { userId, videoId } },
        create: { userId, videoId },
        update: {},
      }),
      prisma.video.update({ where: { id: videoId }, data: { likeCount: { increment: 1 } } }),
    ]);
    await redis.del(`video:meta:${videoId}`);
  }

  async unlike(videoId: string, userId: string) {
    try {
      await prisma.$transaction([
        prisma.like.delete({ where: { userId_videoId: { userId, videoId } } }),
        prisma.video.update({ where: { id: videoId }, data: { likeCount: { decrement: 1 } } }),
      ]);
      await redis.del(`video:meta:${videoId}`);
    } catch { /* like didn't exist */ }
  }

  async getRelated(videoId: string, limit: number) {
    const video = await prisma.video.findUnique({ where: { id: videoId }, select: { category: true, tags: true, channelId: true } });
    if (!video) return [];

    const related = await prisma.video.findMany({
      where: {
        status: 'active', visibility: 'public', id: { not: videoId },
        OR: [
          { category: video.category ?? undefined },
          { channelId: video.channelId },
          { tags: { hasSome: video.tags.slice(0, 3) } },
        ],
      },
      take: limit,
      orderBy: { viewCount: 'desc' },
      include: { channel: { select: { id: true, handle: true, name: true, avatarUrl: true, isVerified: true, subscriberCount: true } } },
    });

    return related.map(this.formatVideo);
  }

  async getCaptions(videoId: string) {
    return prisma.videoCaption.findMany({ where: { videoId } });
  }

  async getChapters(videoId: string) {
    return prisma.videoChapter.findMany({ where: { videoId }, orderBy: { startSeconds: 'asc' } });
  }

  async report(videoId: string, reporterId: string, reason: string, description?: string) {
    await prisma.contentReport.create({
      data: { reporterId, contentType: 'video', contentId: videoId, reason, description },
    });
  }

  async getComments(videoId: string, params: { cursor?: string; limit: number; sort: 'top' | 'newest' }) {
    const { cursor, limit, sort } = params;
    const orderBy = sort === 'top' ? { likeCount: 'desc' as const } : { createdAt: 'desc' as const };

    const where: Record<string, unknown> = { videoId, parentId: null, isModerated: false };
    if (cursor) where.createdAt = { lt: new Date(Buffer.from(cursor, 'base64').toString()) };

    const comments = await prisma.comment.findMany({
      where,
      orderBy,
      take: limit + 1,
      include: { user: { select: { id: true, username: true, displayName: true, avatarUrl: true, role: true } } },
    });

    const hasMore = comments.length > limit;
    const items = hasMore ? comments.slice(0, limit) : comments;
    const nextCursor = hasMore ? Buffer.from(items[items.length - 1].createdAt.toISOString()).toString('base64') : undefined;
    return { data: { comments: items, meta: { nextCursor, hasMore } } };
  }

  async addComment(videoId: string, userId: string, content: string, parentId?: string) {
    if (!content?.trim() || content.length > 5000) throw new AppError('INVALID_CONTENT', 'Comment content invalid', 422);

    const comment = await prisma.$transaction(async (tx) => {
      const c = await tx.comment.create({
        data: { videoId, userId, content: content.trim(), parentId },
        include: { user: { select: { id: true, username: true, displayName: true, avatarUrl: true, role: true } } },
      });
      await tx.video.update({ where: { id: videoId }, data: { commentCount: { increment: 1 } } });
      if (parentId) await tx.comment.update({ where: { id: parentId }, data: { replyCount: { increment: 1 } } });
      return c;
    });
    await redis.del(`video:meta:${videoId}`);
    return comment;
  }

  private formatVideo(video: Record<string, unknown>): Record<string, unknown> {
    return {
      ...video,
      viewCount: Number(video.viewCount),
      totalViewCount: video.totalViewCount ? Number(video.totalViewCount) : undefined,
    };
  }
}
