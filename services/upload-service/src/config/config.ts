import { z } from 'zod'; import dotenv from 'dotenv'; dotenv.config();
const s = z.object({ NODE_ENV: z.enum(['development','staging','production']).default('development'), PORT: z.coerce.number().default(3004), DATABASE_URL: z.string(), REDIS_URL: z.string().default('redis://localhost:6379'), KAFKA_BROKERS: z.string().default('localhost:9092'), AWS_ACCESS_KEY_ID: z.string().default(''), AWS_SECRET_ACCESS_KEY: z.string().default(''), AWS_REGION: z.string().default('us-east-1'), S3_BUCKET: z.string().default('vrstream-content'), S3_ENDPOINT: z.string().optional(), JWT_PUBLIC_KEY: z.string().default(''), ALLOWED_ORIGINS: z.string().default('http://localhost:3000'), MEDIACONVERT_ENDPOINT: z.string().optional(), MEDIACONVERT_ROLE_ARN: z.string().optional() });
const r = s.safeParse(process.env);
if (!r.success) { console.error(r.error.flatten()); process.exit(1); }
export const config = r.data;
