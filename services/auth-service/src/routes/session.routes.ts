import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../utils/prisma';
import { verifyJWT } from '../middleware/verifyJWT';
export async function sessionRoutes(fastify: FastifyInstance) {
  fastify.get('/', { preHandler: [verifyJWT] }, async (req, reply) => {
    const { sub } = (req as FastifyRequest & { user: { sub: string } }).user;
    const sessions = await prisma.refreshToken.findMany({ where: { userId: sub, revoked: false, expiresAt: { gt: new Date() } }, select: { id: true, ipAddress: true, userAgent: true, createdAt: true, expiresAt: true }, orderBy: { createdAt: 'desc' } });
    return reply.send({ success: true, data: sessions });
  });
  fastify.delete('/:id', { preHandler: [verifyJWT] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const { sub } = (req as FastifyRequest & { user: { sub: string } }).user;
    await prisma.refreshToken.updateMany({ where: { id, userId: sub }, data: { revoked: true } });
    return reply.status(204).send();
  });
}
