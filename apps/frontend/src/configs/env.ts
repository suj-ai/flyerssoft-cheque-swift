import { z } from 'zod';

const defaultDemoPassword = 'Passw0rd!';

const envSchema = z.object({
  VITE_API_BASE_URL: z.string().min(1).default('/api/v1'),
  VITE_APP_NAME: z.string().min(1).default('Cheque Swift'),
  VITE_API_MOCK: z.enum(['true', 'false']).default('false'),
  VITE_SHOW_DEMO_ACCOUNTS: z.enum(['true', 'false']).default('false'),
  VITE_DEMO_ADMIN_EMAIL: z.string().email().default('admin@flyers.dev'),
  VITE_DEMO_MEMBER_EMAIL: z.string().email().default('member@flyers.dev'),
  VITE_DEMO_PASSWORD: z.string().min(1).default(defaultDemoPassword),
  DEV: z.boolean(),
  PROD: z.boolean(),
  MODE: z.string(),
});

const parsed = envSchema.safeParse(import.meta.env);

if (!parsed.success) {
  const problems = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n');
  throw new Error(`Invalid frontend environment:\n${problems}`);
}

const configuredDemoPassword = parsed.data.VITE_DEMO_PASSWORD;
const demoPassword =
  configuredDemoPassword === `${defaultDemoPassword}${defaultDemoPassword}`
    ? defaultDemoPassword
    : configuredDemoPassword;

/** Validated, typed environment. Import this instead of reading import.meta.env directly. */
export const env = {
  apiBaseUrl: parsed.data.VITE_API_BASE_URL,
  appName: parsed.data.VITE_APP_NAME,
  /** Serve the API from an in-browser mock (static prototype deploys with no backend). */
  apiMock: parsed.data.VITE_API_MOCK === 'true',
  showDemoCredentials: parsed.data.DEV || parsed.data.VITE_SHOW_DEMO_ACCOUNTS === 'true',
  demoAdminEmail: parsed.data.VITE_DEMO_ADMIN_EMAIL,
  demoMemberEmail: parsed.data.VITE_DEMO_MEMBER_EMAIL,
  demoPassword,
  isDev: parsed.data.DEV,
  isProd: parsed.data.PROD,
  mode: parsed.data.MODE,
} as const;
