import { z } from 'zod';

const envSchema = z.object({
  VITE_API_BASE_URL: z.string().min(1).default('/api/v1'),
  VITE_APP_NAME: z.string().min(1).default('Cheque Swift'),
  DEV: z.boolean(),
  PROD: z.boolean(),
  MODE: z.string(),
});

const parsed = envSchema.safeParse(import.meta.env);

if (!parsed.success) {
  const problems = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n');
  throw new Error(`Invalid frontend environment:\n${problems}`);
}

/** Validated, typed environment. Import this instead of reading import.meta.env directly. */
export const env = {
  apiBaseUrl: parsed.data.VITE_API_BASE_URL,
  appName: parsed.data.VITE_APP_NAME,
  isDev: parsed.data.DEV,
  isProd: parsed.data.PROD,
  mode: parsed.data.MODE,
} as const;
