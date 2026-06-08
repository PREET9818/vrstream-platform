import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import { uploadRoutes } from './routes/upload.routes';
import { config } from './config/config';
import { logger } from './utils/logger';
import { prisma } from './utils/prisma';

const app = Fastify({ logger: false, trustProxy: true });

async function start() {
  await app.register(fastifyHelmet);
  await app.register(fastifyCors, { origin: config.ALLOWED_ORIGINS.split(','), credentials: true });
  await app.register(uploadRoutes, { prefix: '/upload' });
  app.get('/health', async () => ({ status: 'ok', service: 'upload-service' }));
  app.setErrorHandler((err, _req, reply) => {
    reply.status((err as { statusCode?: number }).statusCode ?? 500).send({ success: false, error: { code: (err as { code?: string }).code ?? 'ERROR', message: err.message } });
  });
  await prisma.$connect();
  await app.listen({ port: config.PORT, host: '0.0.0.0' });
  logger.info(`Upload service on port ${config.PORT}`);
}
process.on('SIGTERM', async () => { await app.close(); await prisma.$disconnect(); process.exit(0); });
start().catch((e) => { logger.error(e); process.exit(1); });
