import { z } from 'zod';
import dotenv from 'dotenv'; dotenv.config();
const s = z.object({ NODE_ENV: z.enum(['development','staging','production']).default('development'), PORT: z.coerce.number().default(3003), DATABASE_URL: z.string(), REDIS_URL: z.string().default('redis://localhost:6379'), JWT_PUBLIC_KEY: z.string().default(''), ALLOWED_ORIGINS: z.string().default('http://localhost:3000'), CDN_BASE_URL: z.string().default('http://localhost:9000') });
const r = s.safeParse(process.env);
if (!r.success) { console.error(r.error.flatten()); process.exit(1); }
export const config = r.data;
