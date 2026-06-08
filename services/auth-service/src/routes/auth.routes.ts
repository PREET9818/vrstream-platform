import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { AuthService } from '../services/auth.service';
import { verifyJWT } from '../middleware/verifyJWT';

const svc = new AuthService();

const regSchema = z.object({ username: z.string().min(3).max(32).regex(/^[a-zA-Z0-9_]+$/), email: z.string().email(), password: z.string().min(8).max(128), displayName: z.string().min(1).max(64).optional() });
const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
const tokenSchema = z.object({ refreshToken: z.string().min(1) });

export async function authRoutes(fastify: FastifyInstance) {
  fastify.post('/register', async (req: FastifyRequest, reply: FastifyReply) => {
    const r = regSchema.safeParse(req.body);
    if (!r.success) return reply.status(422).send({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: r.error.flatten() } });
    const data = await svc.register(r.data);
    return reply.status(201).send({ success: true, data });
  });
  fastify.post('/login', async (req: FastifyRequest, reply: FastifyReply) => {
    const r = loginSchema.safeParse(req.body);
    if (!r.success) return reply.status(422).send({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid input' } });
    const data = await svc.login({ ...r.data, ipAddress: req.ip, userAgent: req.headers['user-agent'] });
    return reply.send({ success: true, data });
  });
  fastify.post('/logout', { preHandler: [verifyJWT] }, async (req: FastifyRequest, reply: FastifyReply) => {
    const r = tokenSchema.safeParse(req.body);
    if (!r.success) return reply.status(422).send({ success: false, error: { code: 'VALIDATION_ERROR', message: 'refreshToken required' } });
    const user = (req as FastifyRequest & { user: { sub: string } }).user;
    await svc.logout(r.data.refreshToken, user.sub);
    return reply.status(204).send();
  });
  fastify.post('/refresh', async (req: FastifyRequest, reply: FastifyReply) => {
    const r = tokenSchema.safeParse(req.body);
    if (!r.success) return reply.status(422).send({ success: false, error: { code: 'VALIDATION_ERROR', message: 'refreshToken required' } });
    const data = await svc.refreshTokens({ refreshToken: r.data.refreshToken, ipAddress: req.ip, userAgent: req.headers['user-agent'] });
    return reply.send({ success: true, data });
  });
  fastify.post('/verify-email', async (req: FastifyRequest, reply: FastifyReply) => {
    const { token } = req.body as { token?: string };
    if (!token) return reply.status(422).send({ success: false, error: { code: 'VALIDATION_ERROR', message: 'token required' } });
    await svc.verifyEmail(token);
    return reply.send({ success: true, data: { message: 'Email verified' } });
  });
  fastify.post('/resend-verification', async (req: FastifyRequest, reply: FastifyReply) => {
    const { email } = req.body as { email?: string };
    if (email) await svc.resendVerification(email);
    return reply.send({ success: true, data: { message: 'If registered, a verification email was sent' } });
  });
  fastify.post('/forgot-password', async (req: FastifyRequest, reply: FastifyReply) => {
    const { email } = req.body as { email?: string };
    if (email) await svc.forgotPassword(email);
    return reply.send({ success: true, data: { message: 'If registered, a reset email was sent' } });
  });
  fastify.post('/reset-password', async (req: FastifyRequest, reply: FastifyReply) => {
    const { token, newPassword } = req.body as { token?: string; newPassword?: string };
    if (!token || !newPassword) return reply.status(422).send({ success: false, error: { code: 'VALIDATION_ERROR', message: 'token and newPassword required' } });
    await svc.resetPassword(token, newPassword);
    return reply.send({ success: true, data: { message: 'Password reset successfully' } });
  });
  fastify.get('/me', { preHandler: [verifyJWT] }, async (req: FastifyRequest, reply: FastifyReply) => {
    const user = (req as FastifyRequest & { user: { sub: string } }).user;
    const data = await svc.getProfile(user.sub);
    return reply.send({ success: true, data });
  });
}
