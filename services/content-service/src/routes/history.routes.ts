import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../utils/prisma';
import { verifyJWT } from '../middleware/auth';
export async function historyRoutes(fastify: FastifyInstance) {
  fastify.get('/', { preHandler: [verifyJWT] }, async (req, reply) => {
    const userId = (req as FastifyRequest & { user: { sub: string } }).user.sub;
    const history = await prisma.watchHistory.findMany({ where: { userId }, orderBy: { lastWatchedAt: 'desc' }, take: 50, include: { video: { include: { channel: { select: { id: true, handle: true, name: true, avatarUrl: true, isVerified: true, subscriberCount: true } } } } } });
    return reply.send({ success: true, data: { history: history.map(h => ({ ...h, video: h.video ? { ...h.video, viewCount: Number(h.video.viewCount) } : null })), meta: {} } });
  });
  fastify.delete('/', { preHandler: [verifyJWT] }, async (req, reply) => {
    const userId = (req as FastifyRequest & { user: { sub: string } }).user.sub;
    await prisma.watchHistory.deleteMany({ where: { userId } });
    return reply.status(204).send();
  });
  fastify.delete('/:videoId', { preHandler: [verifyJWT] }, async (req, reply) => {
    const { videoId } = req.params as { videoId: string };
    const userId = (req as FastifyRequest & { user: { sub: string } }).user.sub;
    await prisma.watchHistory.deleteMany({ where: { userId, videoId } });
    return reply.status(204).send();
  });
}
