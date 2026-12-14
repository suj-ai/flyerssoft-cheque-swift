import { registerAs } from '@nestjs/config';
import { envSchema } from './env.validation';

export const appConfig = registerAs('app', () => {
  const env = envSchema.parse(process.env);
  return {
    name: env.APP_NAME,
    env: env.NODE_ENV,
    port: env.PORT,
    apiPrefix: env.API_PREFIX,
    isProduction: env.NODE_ENV === 'production',
    isTest: env.NODE_ENV === 'test',
  };
});

export type AppConfig = ReturnType<typeof appConfig>;
