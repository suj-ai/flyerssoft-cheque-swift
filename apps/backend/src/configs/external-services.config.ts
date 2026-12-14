import { registerAs } from '@nestjs/config';
import { envSchema } from './env.validation';

/** Credentials and options for every third-party integration in src/external-services. */
export const externalServicesConfig = registerAs('externalServices', () => {
  const env = envSchema.parse(process.env);
  return {
    httpTimeoutMs: env.EXTERNAL_HTTP_TIMEOUT_MS,
    mail: {
      provider: env.MAIL_PROVIDER,
      from: env.MAIL_FROM,
      resendApiKey: env.RESEND_API_KEY,
    },
  };
});

export type ExternalServicesConfig = ReturnType<typeof externalServicesConfig>;
