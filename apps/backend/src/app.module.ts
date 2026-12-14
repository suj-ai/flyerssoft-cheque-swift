import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { LoggerModule, type Params } from 'nestjs-pino';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { TimeoutInterceptor } from './common/interceptors/timeout.interceptor';
import { createValidationPipe } from './common/pipes/validation.pipe';
import { configs, validateEnv } from './configs';
import { DatabaseModule } from './database/database.module';
import { ExternalServicesModule } from './external-services/external-services.module';
import { AuthModule } from './features/auth';
import { HealthModule } from './features/health';
import { UsersModule } from './features/users';

@Module({
  imports: [
    // ── Infrastructure ────────────────────────────────────────────
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      load: configs,
      validate: validateEnv,
      envFilePath: ['.env.local', '.env'],
    }),
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => config.getOrThrow<Params>('logger'),
    }),
    DatabaseModule,
    ExternalServicesModule,

    // ── Features ──────────────────────────────────────────────────
    HealthModule,
    AuthModule,
    UsersModule,
  ],
  providers: [
    // Order matters: guards run first (auth → roles), then pipes, then interceptors.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_PIPE, useFactory: createValidationPipe },
    { provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
