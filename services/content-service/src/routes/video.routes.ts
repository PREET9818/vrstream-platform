// services/content-service/src/routes/video.routes.ts
import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { VideoService } from '../services/video.service';
import { verifyJWT, optionalJWT } from '../middleware/auth';

const videoSvc = new VideoService();

const updateSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  description: z.string().max(5000).optional(),
  category: z.string().optional(),
  tags: z.array(z.string()).optional(),
  visibility: z.enum(['public', 'unlisted', 'private', 'subscribers_only']).optional(),
  ageRestricted: z.boolean().optional(),
});

const viewSchema = z.object({
  watchedSeconds: z.number().int().min(0).optional(),
  headsetType: z.string().optional(),
  vrSessionId: z.string().uuid().optional(),
});

export async function videoRoutes(fastify: FastifyInstance) {
  // GET /videos — paginated list
  fastify.get('/', async (req: FastifyRequest, reply: FastifyReply) => {
    const q = req.query as Record<string, string>;
    const videos = await videoSvc.list({
      cursor: q.cursor, limit: Number(q.limit) || 24,
      sort: (q.sort as 'new' | 'views' | 'likes') || 'new',
      category: q.category, channelId: q.channelId, search: q.q,
    });
    return reply.send({ success: true, ...videos });
  });

  // GET /videos/:id
  fastify.get('/:id', { preHandler: [optionalJWT] }, async (req: FastifyRequest, reply: FastifyReply) => {
    const { id } = req.params as { id: string };
    const userId = (req as FastifyRequest & { user?: { sub: string } }).user?.sub;
    const video = await videoSvc.getById(id, userId);
    if (!video) return reply.status(404).send({ success: false, error: { code: 'VIDEO_NOT_FOUND', message: 'Video not found' } });
    return reply.send({ success: true, data: video });
  });

  // GET /videos/:id/stream — signed HLS URL
  fastify.get('/:id/stream', { preHandler: [optionalJWT] }, async (req: FastifyRequest, reply: FastifyReply) => {
    const { id } = req.params as { id: string };
    const info = await videoSvc.getStreamInfo(id);
    if (!info) return reply.status(404).send({ success: false, error: { code: 'VIDEO_NOT_FOUND', message: 'Video not found' } });
    return reply.send({ success: true, data: info });
  });

  // PATCH /videos/:id
  fastify.patch('/:id', { preHandler: [verifyJWT] }, async (req: FastifyRequest, reply: FastifyReply) => {
    const { id } = req.params as { id: string };
    const userId = (req as FastifyRequest & { user: { sub: string } }).user.sub;
    const result = updateSchema.safeParse(req.body);
    if (!result.success) return reply.status(422).send({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid data', details: result.error.flatten() } });
    const video = await videoSvc.update(id, userId, result.data);
    return reply.send({ success: true, data: video });
  });

  // DELETE /videos/:id
  fastify.delete('/:id', { preHandler: [verifyJWT] }, async (req: FastifyRequest, reply: FastifyReply) => {
    const { id } = req.params as { id: string };
    const userId = (req as FastifyRequest & { user: { sub: string } }).user.sub;
    await videoSvc.delete(id, userId);
    return reply.status(204).send();
  });

  // POST /videos/:id/view
  fastify.post('/:id/view', { preHandler: [optionalJWT] }, async (req: FastifyRequest, reply: FastifyReply) => {
    const { id } = req.params as { id: string };
    const userId = (req as FastifyRequest & { user?: { sub: string } }).user?.sub;
    const result = viewSchema.safeParse(req.body);
    await videoSvc.recordView(id, userId, result.success ? result.data : {});
    return reply.status(204).send();
  });

  // POST /videos/:id/like
  fastify.post('/:id/like', { preHandler: [verifyJWT] }, async (req: FastifyRequest, reply: FastifyReply) => {
    const { id } = req.params as { id: string };
    const userId = (req as FastifyRequest & { user: { sub: string } }).user.sub;
    await videoSvc.like(id, userId);
    return reply.status(204).send();
  });

  // DELETE /videos/:id/like
  fastify.delete('/:id/like', { preHandler: [verifyJWT] }, async (req: FastifyRequest, reply: FastifyReply) => {
    const { id } = req.params as { id: string };
    const userId = (req as FastifyRequest & { user: { sub: string } }).user.sub;
    await videoSvc.unlike(id, userId);
    return reply.status(204).send();
  });

  // GET /videos/:id/related
  fastify.get('/:id/related', async (req: FastifyRequest, reply: FastifyReply) => {
    const { id } = req.params as { id: string };
    const q = req.query as { limit?: string };
    const videos = await videoSvc.getRelated(id, Number(q.limit) || 20);
    return reply.send({ success: true, data: { videos, meta: {} } });
  });

  // GET /videos/:id/captions
  fastify.get('/:id/captions', async (req: FastifyRequest, reply: FastifyReply) => {
    const { id } = req.params as { id: string };
    const captions = await videoSvc.getCaptions(id);
    return reply.send({ success: true, data: captions });
  });

  // POST /videos/:id/report
  fastify.post('/:id/report', { preHandler: [verifyJWT] }, async (req: FastifyRequest, reply: FastifyReply) => {
    const { id } = req.params as { id: string };
    const userId = (req as FastifyRequest & { user: { sub: string } }).user.sub;
    const body = req.body as { reason: string; description?: string };
    await videoSvc.report(id, userId, body.reason, body.description);
    return reply.send({ success: true, data: { message: 'Report submitted' } });
  });

  // GET /videos/:id/comments (convenience — calls CommentService)
  fastify.get('/:id/comments', async (req: FastifyRequest, reply: FastifyReply) => {
    const { id } = req.params as { id: string };
    const q = req.query as { cursor?: string; limit?: string; sort?: string };
    const comments = await videoSvc.getComments(id, {
      cursor: q.cursor, limit: Number(q.limit) || 20, sort: q.sort as 'top' | 'newest',
    });
    return reply.send({ success: true, ...comments });
  });

  // POST /videos/:id/comments
  fastify.post('/:id/comments', { preHandler: [verifyJWT] }, async (req: FastifyRequest, reply: FastifyReply) => {
    const { id } = req.params as { id: string };
    const userId = (req as FastifyRequest & { user: { sub: string } }).user.sub;
    const body = req.body as { content: string; parentId?: string };
    const comment = await videoSvc.addComment(id, userId, body.content, body.parentId);
    return reply.status(201).send({ success: true, data: comment });
  });

  // GET /videos/:id/chapters
  fastify.get('/:id/chapters', async (req: FastifyRequest, reply: FastifyReply) => {
    const { id } = req.params as { id: string };
    const chapters = await videoSvc.getChapters(id);
    return reply.send({ success: true, data: chapters });
  });
}
