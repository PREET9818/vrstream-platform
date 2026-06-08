import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
const prisma = new PrismaClient();
async function main() {
  console.log('🌱 Seeding...');
  const adminPw = await bcrypt.hash('Admin123!', 12);
  const admin = await prisma.user.upsert({ where: { email: 'admin@vrstream.io' }, update: {}, create: { username: 'vrstream_admin', email: 'admin@vrstream.io', emailVerified: true, passwordHash: adminPw, displayName: 'VRStream Admin', role: 'admin', status: 'active' } });
  const creatorPw = await bcrypt.hash('Creator123!', 12);
  const creator = await prisma.user.upsert({ where: { email: 'creator@vrstream.io' }, update: {}, create: { username: 'vr_pioneer', email: 'creator@vrstream.io', emailVerified: true, passwordHash: creatorPw, displayName: 'VR Pioneer', role: 'creator', status: 'active' } });
  const channel = await prisma.channel.upsert({ where: { handle: 'vrpioneer' }, update: {}, create: { ownerId: creator.id, handle: 'vrpioneer', name: 'VR Pioneer Studios', description: 'Exploring the world in immersive 360° VR.', category: 'Travel', tags: ['travel','360','nature','vr'], isVerified: true, isMonetized: true } });
  const plans = [
    { name: 'free' as const, priceUsd: 0, billingPeriod: 'monthly' as const, features: JSON.stringify(['4K VR','Basic envs','5 playlists']), stripePriceId: 'price_free' },
    { name: 'premium' as const, priceUsd: 9.99, billingPeriod: 'monthly' as const, features: JSON.stringify(['8K VR','All envs','Unlimited playlists','No ads']), stripePriceId: 'price_premium' },
    { name: 'enterprise' as const, priceUsd: 49.99, billingPeriod: 'monthly' as const, features: JSON.stringify(['Everything','Team mgmt','Analytics API']), stripePriceId: 'price_enterprise' },
  ];
  for (const plan of plans) { await prisma.subscriptionPlan.upsert({ where: { stripePriceId: plan.stripePriceId }, update: {}, create: plan }).catch(() => {}); }
  const videos = [
    { title: '360° Mount Everest Summit - 8K VR', vrType: 'equirectangular_mono' as const, category: 'Adventure' },
    { title: 'Deep Ocean Dive - Coral Reef 360°', vrType: 'equirectangular_stereo' as const, category: 'Nature' },
    { title: 'Tokyo Night Walk - Shinjuku VR', vrType: 'equirectangular_mono' as const, category: 'Travel' },
    { title: 'Northern Lights Iceland 8K', vrType: 'equirectangular_mono' as const, category: 'Nature' },
    { title: 'Space Station VR Experience', vrType: 'equirectangular_mono' as const, category: 'Science' },
  ];
  for (const v of videos) {
    await prisma.video.create({ data: { channelId: channel.id, uploaderId: creator.id, title: v.title, vrType: v.vrType, status: 'active', visibility: 'public', category: v.category, durationSeconds: Math.floor(Math.random()*600+120), viewCount: BigInt(Math.floor(Math.random()*500000)), likeCount: Math.floor(Math.random()*50000), availableQualities: ['4K','8K'], tags: [v.category.toLowerCase(),'360','vr'], publishedAt: new Date(Date.now()-Math.random()*30*86400000) } });
  }
  console.log('✅ Seed complete!\n   Admin: admin@vrstream.io / Admin123!\n   Creator: creator@vrstream.io / Creator123!');
}
main().catch(console.error).finally(() => prisma.$disconnect());
