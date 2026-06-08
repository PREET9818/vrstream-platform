import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../utils/prisma';
import { redis } from '../utils/redis';
import { optionalJWT } from '../middleware/auth';
export async function feedRoutes(fastify: FastifyInstance) {
  fastify.get('/home', { preHandler: [optionalJWT] }, async (req: FastifyRequest, reply: FastifyReply) => {
    const q = req.query as { cursor?: string; limit?: string; category?: string };
    const limit = Math.min(Number(q.limit) || 24, 50);
    const where: Record<string, unknown> = { status: 'active', visibility: 'public' };
    if (q.category) where.category = q.category;
    const videos = await prisma.video.findMany({ where, orderBy: { viewCount: 'desc' }, take: limit, include: { channel: { select: { id: true, handle: true, name: true, avatarUrl: true, isVerified: true, subscriberCount: true } } } });
    return reply.send({ success: true, data: { videos: videos.map(v => ({ ...v, viewCount: Number(v.viewCount) })), meta: { hasMore: false } } });
  });
  fastify.get('/trending', async (_req: FastifyRequest, reply: FastifyReply) => {
    const cached = await redis.get('trending:global');
    if (cached) return reply.send({ success: true, data: { videos: JSON.parse(cached), meta: {} } });
    const since = new Date(Date.now() - 7 * 86400000);
    const videos = await prisma.video.findMany({ where: { status: 'active', visibility: 'public', publishedAt: { gte: since } }, orderBy: { viewCount: 'desc' }, take: 10, include: { channel: { select: { id: true, handle: true, name: true, avatarUrl: true, isVerified: true, subscriberCount: true } } } });
    const fmt = videos.map(v => ({ ...v, viewCount: Number(v.viewCount) }));
    await redis.setex('trending:global', 900, JSON.stringify(fmt));
    return reply.send({ success: true, data: { videos: fmt, meta: {} } });
  });
  fastify.get('/new', async (req: FastifyRequest, reply: FastifyReply) => {
    const q = req.query as { limit?: string };
    const videos = await prisma.video.findMany({ where: { status: 'active', visibility: 'public' }, orderBy: { publishedAt: 'desc' }, take: Number(q.limit) || 24, include: { channel: { select: { id: true, handle: true, name: true, avatarUrl: true, isVerified: true, subscriberCount: true } } } });
    return reply.send({ success: true, data: { videos: videos.map(v => ({ ...v, viewCount: Number(v.viewCount) })), meta: {} } });
  });
  fastify.get('/vr-rooms', async (_req, reply) => {
    const rooms = await prisma.vRRoom.findMany({ where: { status: 'active', isPublic: true }, take: 5, include: { video: { select: { id: true, title: true, thumbnailUrl: true } } } });
    return reply.send({ success: true, data: { rooms } });
  });
}
