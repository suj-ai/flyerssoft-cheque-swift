import { type INestApplication, type ModuleMetadata, VersioningType } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { LoggerModule } from 'nestjs-pino';
import { appConfig } from '../../configs/app.config';
import { AllExceptionsFilter } from '../filters/all-exceptions.filter';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { ResponseInterceptor } from '../interceptors/response.interceptor';
import { createValidationPipe } from '../pipes/validation.pipe';
import type { JwtPayload } from '../types/auth-user';

export const TEST_JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long';

/**
 * Boots an HTTP app with the same global guards, pipe, interceptor and filter as production,
 * so feature tests assert the real response envelope and error codes.
 */
export async function createTestApp(metadata: ModuleMetadata) {
  const moduleRef = await Test.createTestingModule({
    imports: [
      LoggerModule.forRoot({ pinoHttp: { level: 'silent' } }),
      JwtModule.register({
        global: true,
        secret: TEST_JWT_SECRET,
        signOptions: { expiresIn: '5m' },
      }),
      ...(metadata.imports ?? []),
    ],
    controllers: metadata.controllers,
    providers: [
      ...(metadata.providers ?? []),
      { provide: appConfig.KEY, useValue: { isProduction: false } },
      { provide: APP_GUARD, useClass: JwtAuthGuard },
      { provide: APP_GUARD, useClass: RolesGuard },
      { provide: APP_PIPE, useFactory: createValidationPipe },
      { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
      { provide: APP_FILTER, useClass: AllExceptionsFilter },
    ],
  }).compile();

  const app: INestApplication = moduleRef.createNestApplication({ logger: false });
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  await app.init();

  const jwt = moduleRef.get(JwtService);
  const tokenFor = (payload: JwtPayload) => jwt.sign(payload);

  return { app, moduleRef, tokenFor };
}
