import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';
dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });
const env = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    HOST: z.string().trim().min(1).optional(),
    MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\//),
    JWT_SECRET: z.string().min(32),
    CLIENT_ORIGINS: z
      .string()
      .default('http://localhost:5173')
      .transform((value) => value.split(',').map((origin) => origin.trim()))
      .pipe(z.array(z.url()).nonempty()),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
  })
  .safeParse(process.env);
if (!env.success)
  throw new Error(
    'Check backend/.env against .env.example. Invalid settings: ' +
      env.error.issues.map((issue) => issue.path.join('.')).join(', '),
  );
export const production = env.data.NODE_ENV === 'production';
export const config = {
  ...env.data,
  HOST: env.data.HOST ?? (production ? '0.0.0.0' : '127.0.0.1'),
};
if (
  production &&
  config.CLIENT_ORIGINS.some(
    (origin) => !origin.startsWith('https://') || new URL(origin).origin !== origin,
  )
) {
  throw new Error('Production CLIENT_ORIGINS must contain exact HTTPS origins.');
}
