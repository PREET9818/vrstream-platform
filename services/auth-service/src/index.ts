import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import fastifyRateLimit from '@fastify/rate-limit';
import fastifyJwt from '@fastify/jwt';
import { authRoutes } from './routes/auth.routes';
import { sessionRoutes } from './routes/session.routes';
import { config } from './config/config';
import { logger } from './utils/logger';
import { prisma } from './utils/prisma';
import { redis } from './utils/redis';
import { AuthService } from './services/auth.service';
import { setFastifyApp } from './services/auth.service';

export const app = Fastify({ logger: false, trustProxy: true, genReqId: () => crypto.randomUUID() });

async function build() {
  await app.register(fastifyHelmet);
  await app.register(fastifyCors, { origin: config.ALLOWED_ORIGINS.split(','), credentials: true });
  await app.register(fastifyRateLimit, { global: true, max: 200, timeWindow: '1 minute', redis });
  await app.register(fastifyJwt, {
    secret: { private: config.JWT_PRIVATE_KEY || 'dev-secret', public: config.JWT_PUBLIC_KEY || 'dev-secret' },
    sign: { algorithm: config.JWT_PRIVATE_KEY ? 'RS256' : 'HS256', expiresIn: '15m', issuer: config.JWT_ISSUER, audience: config.JWT_AUDIENCE },
    verify: { algorithms: [config.JWT_PRIVATE_KEY ? 'RS256' : 'HS256'], issuer: config.JWT_ISSUER, audience: config.JWT_AUDIENCE },
  });
  setFastifyApp(app);
  await app.register(authRoutes, { prefix: '/auth' });
  await app.register(sessionRoutes, { prefix: '/auth/sessions' });
  app.get('/health', async () => ({ status: 'ok', service: 'auth-service', ts: new Date().toISOString() }));
  app.get('/.well-known/jwks.json', async () => ({ keys: [{ kty: 'RSA', use: 'sig', alg: 'RS256', kid: 'vrstream-1' }] }));
  app.setErrorHandler((error, _req, reply) => {
    const status = (error as { statusCode?: number }).statusCode ?? 500;
    const code = (error as { code?: string }).code ?? 'INTERNAL_ERROR';
    reply.status(status).send({ success: false, error: { code, message: error.message } });
  });
  return app;
}

async function start() {
  await build();
  await prisma.$connect();
  await redis.connect().catch(() => {});
  await app.listen({ port: config.PORT, host: '0.0.0.0' });
  logger.info('Auth service running on port ' + config.PORT);
}

process.on('SIGTERM', async () => { await app.close(); await prisma.$disconnect(); process.exit(0); });
start().catch(e => { logger.error(e); process.exit(1); });
