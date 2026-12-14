import { registerAs } from '@nestjs/config';
import { envSchema } from './env.validation';

export const authConfig = registerAs('auth', () => {
  const env = envSchema.parse(process.env);
  return {
    jwtSecret: env.JWT_SECRET,
    jwtExpiresIn: env.JWT_EXPIRES_IN,
  };
});

export type AuthConfig = ReturnType<typeof authConfig>;
