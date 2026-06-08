import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../utils/prisma';
import { verifyJWT } from '../middleware/auth';
export async function commentRoutes(fastify: FastifyInstance) {
  fastify.patch('/:id', { preHandler: [verifyJWT] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const userId = (req as FastifyRequest & { user: { sub: string } }).user.sub;
    const body = req.body as { content: string };
    const c = await prisma.comment.findUnique({ where: { id }, select: { userId: true } });
    if (!c || c.userId !== userId) return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN', message: 'Forbidden' } });
    const updated = await prisma.comment.update({ where: { id }, data: { content: body.content, updatedAt: new Date() } });
    return reply.send({ success: true, data: updated });
  });
  fastify.delete('/:id', { preHandler: [verifyJWT] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const userId = (req as FastifyRequest & { user: { sub: string } }).user.sub;
    const c = await prisma.comment.findUnique({ where: { id }, select: { userId: true } });
    if (!c || c.userId !== userId) return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN', message: 'Forbidden' } });
    await prisma.comment.delete({ where: { id } });
    return reply.status(204).send();
  });
  fastify.post('/:id/like', { preHandler: [verifyJWT] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    await prisma.comment.update({ where: { id }, data: { likeCount: { increment: 1 } } });
    return reply.status(204).send();
  });
}
