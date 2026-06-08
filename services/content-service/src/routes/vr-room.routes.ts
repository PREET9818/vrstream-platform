import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../utils/prisma';
import { verifyJWT } from '../middleware/auth';
export async function vrRoomRoutes(fastify: FastifyInstance) {
  fastify.get('/', async (_req, reply) => {
    const rooms = await prisma.vRRoom.findMany({ where: { status: 'active', isPublic: true }, orderBy: { createdAt: 'desc' }, take: 20, include: { video: { select: { id: true, title: true, thumbnailUrl: true } }, host: { select: { id: true, username: true, displayName: true, avatarUrl: true } } } });
    return reply.send({ success: true, data: { rooms, meta: {} } });
  });
  fastify.get('/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const room = await prisma.vRRoom.findUnique({ where: { id }, include: { video: true, host: { select: { id: true, username: true, displayName: true, avatarUrl: true } }, participants: { include: { user: { select: { id: true, username: true, displayName: true, avatarUrl: true } } } } } });
    if (!room) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Room not found' } });
    return reply.send({ success: true, data: room });
  });
  fastify.post('/', { preHandler: [verifyJWT] }, async (req, reply) => {
    const hostId = (req as FastifyRequest & { user: { sub: string } }).user.sub;
    const body = req.body as { videoId: string; name?: string; isPublic?: boolean; maxParticipants?: number; environment?: string };
    const room = await prisma.vRRoom.create({ data: { hostId, videoId: body.videoId, name: body.name, isPublic: body.isPublic ?? true, maxParticipants: body.maxParticipants ?? 20, environment: body.environment ?? 'luxury-cinema' } });
    return reply.status(201).send({ success: true, data: room });
  });
  fastify.post('/:id/join', { preHandler: [verifyJWT] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const userId = (req as FastifyRequest & { user: { sub: string } }).user.sub;
    const room = await prisma.vRRoom.findUnique({ where: { id }, select: { currentParticipants: true, maxParticipants: true, status: true } });
    if (!room) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Room not found' } });
    if (room.status !== 'active') return reply.status(410).send({ success: false, error: { code: 'ROOM_ENDED', message: 'Room has ended' } });
    if (room.currentParticipants >= room.maxParticipants) return reply.status(409).send({ success: false, error: { code: 'ROOM_FULL', message: 'Room is full' } });
    await prisma.$transaction([
      prisma.vRRoomParticipant.upsert({ where: { roomId_userId: { roomId: id, userId } }, create: { roomId: id, userId }, update: { leftAt: null } }),
      prisma.vRRoom.update({ where: { id }, data: { currentParticipants: { increment: 1 } } }),
    ]);
    return reply.send({ success: true, data: { wsUrl: `${process.env.VR_SESSION_WS_URL ?? 'ws://localhost:3007'}/vr-rooms/${id}/ws` } });
  });
  fastify.post('/:id/leave', { preHandler: [verifyJWT] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const userId = (req as FastifyRequest & { user: { sub: string } }).user.sub;
    await prisma.$transaction([
      prisma.vRRoomParticipant.updateMany({ where: { roomId: id, userId, leftAt: null }, data: { leftAt: new Date() } }),
      prisma.vRRoom.update({ where: { id }, data: { currentParticipants: { decrement: 1 } } }),
    ]);
    return reply.status(204).send();
  });
}
