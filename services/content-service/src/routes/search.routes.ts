import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../utils/prisma';
import { redis } from '../utils/redis';
export async function searchRoutes(fastify: FastifyInstance) {
  fastify.get('/', async (req: FastifyRequest, reply: FastifyReply) => {
    const q = req.query as { q?: string; sort?: string; limit?: string };
    if (!q.q?.trim()) return reply.send({ success: true, data: { videos: [], channels: [], meta: { totalResults: 0 } } });
    const limit = Math.min(Number(q.limit) || 24, 50);
    const cacheKey = `search:${Buffer.from(q.q).toString('base64url').slice(0,32)}`;
    const cached = await redis.get(cacheKey);
    if (cached) return reply.send({ success: true, data: JSON.parse(cached) });
    const where = { status: 'active' as never, visibility: 'public' as never, OR: [{ title: { contains: q.q, mode: 'insensitive' as never } }, { description: { contains: q.q, mode: 'insensitive' as never } }, { tags: { hasSome: [q.q.toLowerCase()] } }] };
    const orderBy = q.sort === 'views' ? { viewCount: 'desc' as const } : { publishedAt: 'desc' as const };
    const [videos, channels] = await Promise.all([
      prisma.video.findMany({ where, orderBy, take: limit, include: { channel: { select: { id: true, handle: true, name: true, avatarUrl: true, isVerified: true, subscriberCount: true } } } }),
      prisma.channel.findMany({ where: { OR: [{ name: { contains: q.q, mode: 'insensitive' } }, { handle: { contains: q.q, mode: 'insensitive' } }] }, take: 5 }),
    ]);
    const result = { videos: videos.map(v => ({ ...v, viewCount: Number(v.viewCount) })), channels, meta: { totalResults: videos.length + channels.length, query: q.q } };
    await redis.setex(cacheKey, 300, JSON.stringify(result));
    return reply.send({ success: true, data: result });
  });
  fastify.get('/suggestions', async (req: FastifyRequest, reply: FastifyReply) => {
    const q = req.query as { q?: string };
    if (!q.q?.trim()) return reply.send({ success: true, data: [] });
    const videos = await prisma.video.findMany({ where: { title: { startsWith: q.q, mode: 'insensitive' }, status: 'active', visibility: 'public' }, select: { title: true }, take: 8, orderBy: { viewCount: 'desc' } });
    return reply.send({ success: true, data: [...new Set(videos.map(v => v.title))].slice(0,8) });
  });
}
