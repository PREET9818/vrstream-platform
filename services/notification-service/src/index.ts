import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import { Kafka } from 'kafkajs';
import { Redis } from 'ioredis';
import { PrismaClient } from '@prisma/client';
import pino from 'pino';

const logger = pino({ base: { service: 'notification-service' } });
const prisma = new PrismaClient();
const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379');
const app = Fastify({ logger: false, trustProxy: true });
const sseClients = new Map<string, Set<import('http').ServerResponse>>();

async function start() {
  await app.register(fastifyCors, { origin: (process.env.ALLOWED_ORIGINS ?? 'http://localhost:3000').split(','), credentials: true });

  app.get('/health', async () => ({ status: 'ok', service: 'notification-service' }));

  // SSE stream for real-time notifications
  app.get('/notifications/stream', async (req, reply) => {
    const token = (req.query as { token?: string }).token;
    if (!token) { reply.status(401).send('Unauthorized'); return; }
    reply.raw.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'Connection': 'keep-alive', 'X-Accel-Buffering': 'no' });
    reply.raw.write('data: {"type":"connected"}\n\n');
    const userId = token; // In production, verify JWT and extract userId
    if (!sseClients.has(userId)) sseClients.set(userId, new Set());
    sseClients.get(userId)!.add(reply.raw);
    const ping = setInterval(() => { reply.raw.write(':ping\n\n'); }, 30000);
    req.raw.on('close', () => { clearInterval(ping); sseClients.get(userId)?.delete(reply.raw); });
  });

  // Get notifications
  app.get('/notifications', async (req, reply) => {
    const userId = (req.query as { userId?: string }).userId;
    if (!userId) return reply.status(401).send({ success: false, error: { code: 'UNAUTHORIZED', message: 'Auth required' } });
    const notifications = await prisma.notification.findMany({ where: { recipientId: userId }, orderBy: { createdAt: 'desc' }, take: 50 });
    return reply.send({ success: true, data: { notifications, meta: {} } });
  });

  // Mark read
  app.patch('/notifications/:id/read', async (req, reply) => {
    const { id } = req.params as { id: string };
    await prisma.notification.update({ where: { id }, data: { isRead: true } });
    return reply.status(204).send();
  });

  app.patch('/notifications/mark-all-read', async (req, reply) => {
    const body = req.body as { userId: string };
    await prisma.notification.updateMany({ where: { recipientId: body.userId, isRead: false }, data: { isRead: true } });
    return reply.status(204).send();
  });

  // Kafka consumer for notification events
  const kafka = new Kafka({ brokers: (process.env.KAFKA_BROKERS ?? 'localhost:9092').split(',') });
  const consumer = kafka.consumer({ groupId: 'notification-service' });

  await consumer.connect();
  await consumer.subscribe({ topics: ['notification.send', 'video.transcoded'], fromBeginning: false });

  await consumer.run({
    eachMessage: async ({ topic, message }) => {
      if (!message.value) return;
      const data = JSON.parse(message.value.toString());

      if (topic === 'video.transcoded') {
        // Notify uploader their video is ready
        const video = await prisma.video.findUnique({ where: { id: data.videoId }, select: { uploaderId: true, title: true } });
        if (video) {
          const notification = await prisma.notification.create({
            data: { recipientId: video.uploaderId, type: 'video_moderated', title: 'Video Published', body: `"${video.title}" is now live!`, actionUrl: `/watch/${data.videoId}` },
          });
          sendSSE(video.uploaderId, { type: 'NOTIFICATION', payload: notification });
        }
      }

      if (topic === 'notification.send') {
        const notification = await prisma.notification.create({ data: data });
        sendSSE(data.recipientId, { type: 'NOTIFICATION', payload: notification });
      }
    },
  });

  await prisma.$connect();
  await app.listen({ port: Number(process.env.PORT ?? 3009), host: '0.0.0.0' });
  logger.info('Notification service started on port ' + (process.env.PORT ?? 3009));
}

function sendSSE(userId: string, data: unknown) {
  const clients = sseClients.get(userId);
  if (!clients) return;
  const payload = `data: ${JSON.stringify(data)}\n\n`;
  clients.forEach((client) => { try { client.write(payload); } catch { clients.delete(client); } });
}

start().catch((e) => { logger.error(e); process.exit(1); });
