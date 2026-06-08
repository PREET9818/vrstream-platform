import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { UploadService } from '../services/upload.service';
import jwt from 'jsonwebtoken';
import { config } from '../config/config';
import { AppError } from '../utils/errors';

const uploadSvc = new UploadService();

async function verifyJWT(req: FastifyRequest, _reply: FastifyReply) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) throw new AppError('UNAUTHORIZED', 'Auth required', 401);
  try { (req as FastifyRequest & { user: unknown }).user = jwt.verify(auth.slice(7), config.JWT_PUBLIC_KEY, { algorithms: ['RS256'] }); }
  catch { throw new AppError('UNAUTHORIZED', 'Invalid token', 401); }
}

export async function uploadRoutes(fastify: FastifyInstance) {
  fastify.post('/initiate', { preHandler: [verifyJWT] }, async (req: FastifyRequest, reply: FastifyReply) => {
    const user = (req as FastifyRequest & { user: { sub: string; channelId?: string } }).user;
    const body = req.body as { filename: string; mimeType: string; fileSizeBytes: number; title: string; description?: string; vrType: string; category?: string; tags?: string[]; visibility?: string; channelId: string };
    const result = await uploadSvc.initiateUpload(user.sub, body.channelId, body as never);
    return reply.status(201).send({ success: true, data: result });
  });

  fastify.post('/:uploadId/complete', { preHandler: [verifyJWT] }, async (req: FastifyRequest, reply: FastifyReply) => {
    const { uploadId } = req.params as { uploadId: string };
    const user = (req as FastifyRequest & { user: { sub: string } }).user;
    const body = req.body as { parts: Array<{ ETag: string; PartNumber: number }> };
    const result = await uploadSvc.completeUpload(uploadId, user.sub, body.parts);
    return reply.send({ success: true, data: result });
  });

  fastify.get('/:uploadId/status', { preHandler: [verifyJWT] }, async (req: FastifyRequest, reply: FastifyReply) => {
    const { uploadId } = req.params as { uploadId: string };
    const user = (req as FastifyRequest & { user: { sub: string } }).user;
    const status = await uploadSvc.getUploadStatus(uploadId, user.sub);
    return reply.send({ success: true, data: status });
  });

  fastify.delete('/:uploadId', { preHandler: [verifyJWT] }, async (req: FastifyRequest, reply: FastifyReply) => {
    const { uploadId } = req.params as { uploadId: string };
    const user = (req as FastifyRequest & { user: { sub: string } }).user;
    await uploadSvc.abortUpload(uploadId, user.sub);
    return reply.status(204).send();
  });
}
