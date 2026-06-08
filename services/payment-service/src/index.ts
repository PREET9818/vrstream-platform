import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import Stripe from 'stripe';
import { PrismaClient } from '@prisma/client';
import pino from 'pino';
import dotenv from 'dotenv'; dotenv.config();

const logger = pino({ base: { service: 'payment-service' } });
const prisma = new PrismaClient();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? '', { apiVersion: '2024-04-10' });
const app = Fastify({ logger: false, trustProxy: true });

async function start() {
  await app.register(fastifyCors, { origin: (process.env.ALLOWED_ORIGINS ?? 'http://localhost:3000').split(','), credentials: true });
  app.get('/health', async () => ({ status: 'ok', service: 'payment-service' }));

  // Get subscription plans
  app.get('/subscriptions/plans', async (_req, reply) => {
    const plans = await prisma.subscriptionPlan.findMany({ where: { isActive: true } });
    return reply.send({ success: true, data: plans.map(p => ({ ...p, priceUsd: Number(p.priceUsd) })) });
  });

  // Create checkout session
  app.post('/subscriptions/subscribe', async (req, reply) => {
    const body = req.body as { planId: string; userId: string; successUrl: string; cancelUrl: string };
    const plan = await prisma.subscriptionPlan.findUnique({ where: { id: body.planId } });
    if (!plan) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Plan not found' } });
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [{ price: plan.stripePriceId, quantity: 1 }],
      success_url: body.successUrl,
      cancel_url: body.cancelUrl,
      metadata: { userId: body.userId, planId: body.planId },
    });
    return reply.send({ success: true, data: { url: session.url } });
  });

  // Get current subscription
  app.get('/subscriptions/current', async (req, reply) => {
    const userId = (req.query as { userId?: string }).userId;
    if (!userId) return reply.status(401).send({ success: false, error: { code: 'UNAUTHORIZED', message: 'Auth required' } });
    const sub = await prisma.userSubscription.findUnique({ where: { userId }, include: { plan: true } });
    return reply.send({ success: true, data: sub ? { ...sub, plan: sub.plan ? { ...sub.plan, priceUsd: Number(sub.plan.priceUsd) } : null } : null });
  });

  // Send tip
  app.post('/tips/:channelId', async (req, reply) => {
    const { channelId } = req.params as { channelId: string };
    const body = req.body as { senderId: string; amountUsd: number; message?: string; videoId?: string };
    const intent = await stripe.paymentIntents.create({
      amount: Math.round(body.amountUsd * 100),
      currency: 'usd',
      metadata: { channelId, senderId: body.senderId, type: 'tip' },
    });
    const tip = await prisma.tip.create({
      data: { senderId: body.senderId, channelId, videoId: body.videoId, amountUsd: body.amountUsd, message: body.message, stripePaymentIntentId: intent.id, status: 'pending' },
    });
    return reply.status(201).send({ success: true, data: { tipId: tip.id, clientSecret: intent.client_secret } });
  });

  // Creator earnings
  app.get('/monetization/earnings', async (req, reply) => {
    const channelId = (req.query as { channelId?: string }).channelId;
    if (!channelId) return reply.status(400).send({ success: false, error: { code: 'MISSING_PARAM', message: 'channelId required' } });
    const earnings = await prisma.creatorEarning.findMany({ where: { channelId }, orderBy: { periodStart: 'desc' }, take: 12 });
    return reply.send({ success: true, data: earnings.map(e => ({ ...e, adRevenue: Number(e.adRevenue), subscriptionRevenue: Number(e.subscriptionRevenue), tipRevenue: Number(e.tipRevenue), totalRevenue: Number(e.totalRevenue) })) });
  });

  // Stripe webhook
  app.post('/webhooks/stripe', { config: { rawBody: true } }, async (req, reply) => {
    const sig = req.headers['stripe-signature'] as string;
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(req.rawBody as Buffer, sig, process.env.STRIPE_WEBHOOK_SECRET ?? '');
    } catch { return reply.status(400).send('Webhook signature verification failed'); }

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode === 'subscription' && session.metadata?.userId) {
          const subscription = await stripe.subscriptions.retrieve(session.subscription as string);
          await prisma.userSubscription.upsert({
            where: { userId: session.metadata.userId },
            create: { userId: session.metadata.userId, planId: session.metadata.planId, stripeSubscriptionId: subscription.id, stripeCustomerId: session.customer as string, status: 'active', currentPeriodStart: new Date(subscription.current_period_start * 1000), currentPeriodEnd: new Date(subscription.current_period_end * 1000) },
            update: { status: 'active', currentPeriodStart: new Date(subscription.current_period_start * 1000), currentPeriodEnd: new Date(subscription.current_period_end * 1000) },
          });
        }
        break;
      }
      case 'payment_intent.succeeded': {
        const intent = event.data.object as Stripe.PaymentIntent;
        if (intent.metadata?.type === 'tip') {
          await prisma.tip.updateMany({ where: { stripePaymentIntentId: intent.id }, data: { status: 'completed' } });
        }
        break;
      }
      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription;
        await prisma.userSubscription.updateMany({ where: { stripeSubscriptionId: sub.id }, data: { status: 'cancelled' } });
        break;
      }
    }
    return reply.send({ received: true });
  });

  await prisma.$connect();
  await app.listen({ port: Number(process.env.PORT ?? 3012), host: '0.0.0.0' });
  logger.info('Payment service started');
}

start().catch((e) => { logger.error(e); process.exit(1); });
