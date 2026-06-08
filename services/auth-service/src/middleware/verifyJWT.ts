import type { FastifyRequest, FastifyReply } from 'fastify';
import { AppError } from '../utils/errors';
export async function verifyJWT(req: FastifyRequest, _reply: FastifyReply) {
  try { await req.jwtVerify(); }
  catch { throw new AppError('UNAUTHORIZED', 'Valid authentication token required', 401); }
}
export function requireRole(...roles: string[]) {
  return async (req: FastifyRequest, reply: FastifyReply) => {
    await verifyJWT(req, reply);
    const user = (req as FastifyRequest & { user: { role: string } }).user;
    if (!roles.includes(user.role)) throw new AppError('FORBIDDEN', 'Insufficient permissions', 403);
  };
}
