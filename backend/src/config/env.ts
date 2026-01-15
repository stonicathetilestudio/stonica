import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  SUPERADMIN_API_KEY: z.string().min(16).optional(),
  PORT: z
    .string()
    .default('3000')
    .transform((v: string) => Number(v))
    .pipe(z.number().int().min(1).max(65535)),
  DATABASE_URL: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_TTL_SECONDS: z
    .string()
    .default('900')
    .transform((v: string) => Number(v))
    .pipe(
      z
        .number()
        .int()
        .min(60)
        .max(60 * 60 * 24),
    ),
  JWT_REFRESH_TTL_SECONDS: z
    .string()
    .default(String(60 * 60 * 24 * 30))
    .transform((v: string) => Number(v))
    .pipe(
      z
        .number()
        .int()
        .min(60 * 60)
        .max(60 * 60 * 24 * 365),
    ),

  AWS_REGION: z.string().optional(),
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),
  S3_BUCKET: z.string().optional(),
  S3_ENDPOINT: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(config);
  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    throw new Error(
      `Invalid environment variables: ${JSON.stringify(flattened.fieldErrors)}`,
    );
  }
  return parsed.data;
}
