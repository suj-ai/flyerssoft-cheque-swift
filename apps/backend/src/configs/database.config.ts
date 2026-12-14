import { registerAs } from '@nestjs/config';
import type { MongooseModuleOptions } from '@nestjs/mongoose';
import { envSchema } from './env.validation';

export const databaseConfig = registerAs('database', () => {
  const env = envSchema.parse(process.env);
  const options: MongooseModuleOptions = {
    uri: env.MONGODB_URI,
    autoIndex: env.NODE_ENV !== 'production',
    serverSelectionTimeoutMS: 5_000,
    maxPoolSize: 20,
  };
  return options;
});

export type DatabaseConfig = ReturnType<typeof databaseConfig>;
