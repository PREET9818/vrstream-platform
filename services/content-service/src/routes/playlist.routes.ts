import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../utils/prisma';
import { verifyJWT } from '../middleware/auth';
export async function playlistRoutes(fastify: FastifyInstance) {
  fastify.get('/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const pl = await prisma.playlist.findUnique({ where: { id }, include: { videos: { include: { video: true }, orderBy: { position: 'asc' } } } });
    if (!pl) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Playlist not found' } });
    return reply.send({ success: true, data: pl });
  });
  fastify.post('/', { preHandler: [verifyJWT] }, async (req, reply) => {
    const userId = (req as FastifyRequest & { user: { sub: string } }).user.sub;
    const body = req.body as { title: string; description?: string; visibility?: string };
    const pl = await prisma.playlist.create({ data: { ownerId: userId, title: body.title, description: body.description, visibility: (body.visibility as never) ?? 'public' } });
    return reply.status(201).send({ success: true, data: pl });
  });
  fastify.delete('/:id', { preHandler: [verifyJWT] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const userId = (req as FastifyRequest & { user: { sub: string } }).user.sub;
    const pl = await prisma.playlist.findUnique({ where: { id }, select: { ownerId: true } });
    if (!pl || pl.ownerId !== userId) return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN', message: 'Forbidden' } });
    await prisma.playlist.delete({ where: { id } });
    return reply.status(204).send();
  });
  fastify.post('/:id/videos/:videoId', { preHandler: [verifyJWT] }, async (req, reply) => {
    const { id, videoId } = req.params as { id: string; videoId: string };
    const count = await prisma.playlistVideo.count({ where: { playlistId: id } });
    await prisma.playlistVideo.create({ data: { playlistId: id, videoId, position: count + 1 } });
    return reply.status(204).send();
  });
  fastify.delete('/:id/videos/:videoId', { preHandler: [verifyJWT] }, async (req, reply) => {
    const { id, videoId } = req.params as { id: string; videoId: string };
    await prisma.playlistVideo.delete({ where: { playlistId_videoId: { playlistId: id, videoId } } });
    return reply.status(204).send();
  });
}
