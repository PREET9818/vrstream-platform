// services/content-service/src/index.ts
import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import fastifyRateLimit from '@fastify/rate-limit';
import { videoRoutes } from './routes/video.routes';
import { feedRoutes } from './routes/feed.routes';
import { channelRoutes } from './routes/channel.routes';
import { playlistRoutes } from './routes/playlist.routes';
import { commentRoutes } from './routes/comment.routes';
import { searchRoutes } from './routes/search.routes';
import { historyRoutes } from './routes/history.routes';
import { vrRoomRoutes } from './routes/vr-room.routes';
import { config } from './config';
import { logger } from './utils/logger';
import { prisma } from './utils/prisma';
import { redis } from './utils/redis';

export const app = Fastify({ logger: false, trustProxy: true });

async function build() {
  await app.register(fastifyHelmet);
  await app.register(fastifyCors, { origin: config.ALLOWED_ORIGINS.split(','), credentials: true });
  await app.register(fastifyRateLimit, {
    max: 300, timeWindow: '1 minute', redis,
    errorResponseBuilder: () => ({ success: false, error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many requests' } }),
  });

  app.addHook('onRequest', async (req) => {
    logger.info({ reqId: req.id, method: req.method, url: req.url }, 'Request');
  });

  await app.register(videoRoutes,    { prefix: '/videos' });
  await app.register(feedRoutes,     { prefix: '/feed' });
  await app.register(channelRoutes,  { prefix: '/channels' });
  await app.register(playlistRoutes, { prefix: '/playlists' });
  await app.register(commentRoutes,  { prefix: '/comments' });
  await app.register(searchRoutes,   { prefix: '/search' });
  await app.register(historyRoutes,  { prefix: '/history' });
  await app.register(vrRoomRoutes,   { prefix: '/vr-rooms' });

  app.get('/health', async () => ({ status: 'ok', service: 'content-service' }));
  app.setErrorHandler((error, req, reply) => {
    logger.error({ reqId: req.id, error }, 'Error');
    reply.status(error.statusCode ?? 500).send({
      success: false, error: { code: error.code ?? 'INTERNAL_ERROR', message: error.message },
    });
  });
  return app;
}

async function start() {
  try {
    await build();
    await prisma.$connect();
    await app.listen({ port: config.PORT, host: '0.0.0.0' });
    logger.info(`Content service on port ${config.PORT}`);
  } catch (err) {
    logger.error(err);
    await prisma.$disconnect();
    process.exit(1);
  }
}

process.on('SIGTERM', async () => {
  await app.close(); await prisma.$disconnect(); await redis.quit(); process.exit(0);
});

start();
