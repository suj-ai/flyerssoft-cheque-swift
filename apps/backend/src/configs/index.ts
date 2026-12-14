import { appConfig } from './app.config';
import { authConfig } from './auth.config';
import { corsConfig } from './cors.config';
import { databaseConfig } from './database.config';
import { externalServicesConfig } from './external-services.config';
import { loggerConfig } from './logger.config';

export * from './app.config';
export * from './auth.config';
export * from './cors.config';
export * from './database.config';
export * from './env.validation';
export * from './external-services.config';
export * from './logger.config';

/** Every config namespace, loaded once by ConfigModule.forRoot in AppModule. */
export const configs = [
  appConfig,
  authConfig,
  corsConfig,
  databaseConfig,
  externalServicesConfig,
  loggerConfig,
];
