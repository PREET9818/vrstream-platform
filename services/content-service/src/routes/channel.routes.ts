import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../utils/prisma';
import { verifyJWT } from '../middleware/auth';
export async function channelRoutes(fastify: FastifyInstance) {
  fastify.get('/:id', async (req: FastifyRequest, reply: FastifyReply) => {
    const { id } = req.params as { id: string };
    const ch = await prisma.channel.findUnique({ where: { id }, include: { owner: { select: { id: true, username: true, displayName: true, avatarUrl: true } } } });
    if (!ch) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Channel not found' } });
    return reply.send({ success: true, data: { ...ch, subscriberCount: Number(ch.subscriberCount), totalViewCount: Number(ch.totalViewCount) } });
  });
  fastify.post('/', { preHandler: [verifyJWT] }, async (req: FastifyRequest, reply: FastifyReply) => {
    const userId = (req as FastifyRequest & { user: { sub: string } }).user.sub;
    const body = req.body as { handle: string; name: string; description?: string };
    const ch = await prisma.channel.create({ data: { ownerId: userId, handle: body.handle, name: body.name, description: body.description } });
    return reply.status(201).send({ success: true, data: ch });
  });
  fastify.post('/:id/subscribe', { preHandler: [verifyJWT] }, async (req: FastifyRequest, reply: FastifyReply) => {
    const { id } = req.params as { id: string };
    const userId = (req as FastifyRequest & { user: { sub: string } }).user.sub;
    await prisma.$transaction([
      prisma.subscription.upsert({ where: { subscriberId_channelId: { subscriberId: userId, channelId: id } }, create: { subscriberId: userId, channelId: id }, update: {} }),
      prisma.channel.update({ where: { id }, data: { subscriberCount: { increment: 1 } } }),
    ]);
    return reply.status(204).send();
  });
  fastify.delete('/:id/subscribe', { preHandler: [verifyJWT] }, async (req: FastifyRequest, reply: FastifyReply) => {
    const { id } = req.params as { id: string };
    const userId = (req as FastifyRequest & { user: { sub: string } }).user.sub;
    try {
      await prisma.$transaction([
        prisma.subscription.delete({ where: { subscriberId_channelId: { subscriberId: userId, channelId: id } } }),
        prisma.channel.update({ where: { id }, data: { subscriberCount: { decrement: 1 } } }),
      ]);
    } catch { /* not subscribed */ }
    return reply.status(204).send();
  });
  fastify.get('/:id/videos', async (req: FastifyRequest, reply: FastifyReply) => {
    const { id } = req.params as { id: string };
    const q = req.query as { limit?: string };
    const videos = await prisma.video.findMany({ where: { channelId: id, status: 'active', visibility: 'public' }, orderBy: { publishedAt: 'desc' }, take: Number(q.limit) || 24, include: { channel: { select: { id: true, handle: true, name: true, avatarUrl: true, isVerified: true, subscriberCount: true } } } });
    return reply.send({ success: true, data: { videos: videos.map(v => ({ ...v, viewCount: Number(v.viewCount) })), meta: {} } });
  });
}
