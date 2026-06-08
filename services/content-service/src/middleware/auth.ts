import type { FastifyRequest, FastifyReply } from 'fastify';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/errors';
const key = () => process.env.JWT_PUBLIC_KEY ?? '';
export async function verifyJWT(req: FastifyRequest, _reply: FastifyReply) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) throw new AppError('UNAUTHORIZED','Auth required',401);
  try { (req as FastifyRequest & { user: unknown }).user = jwt.verify(auth.slice(7), key(), { algorithms:['RS256'] }); }
  catch { throw new AppError('UNAUTHORIZED','Invalid token',401); }
}
export async function optionalJWT(req: FastifyRequest, _reply: FastifyReply) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) return;
  try { (req as FastifyRequest & { user: unknown }).user = jwt.verify(auth.slice(7), key(), { algorithms:['RS256'] }); } catch { /* ok */ }
}
