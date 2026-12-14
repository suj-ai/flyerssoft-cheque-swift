import 'reflect-metadata';
import { VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { bodyParserErrorMiddleware } from './common/filters/body-parser-error.middleware';
import type { AppConfig } from './configs/app.config';
import type { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  const config = app.get(ConfigService);
  const appConfig = config.getOrThrow<AppConfig>('app');

  app.useLogger(app.get(Logger));
  app.use(helmet());
  app.enableCors(config.getOrThrow<CorsOptions>('cors'));
  app.useBodyParser('json', { limit: '1mb' });
  app.use(bodyParserErrorMiddleware);
  app.setGlobalPrefix(appConfig.apiPrefix);
  // Routes are /api/v1/... ; VERSION_NEUTRAL controllers (health) stay at /api/...
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.enableShutdownHooks();

  if (!appConfig.isProduction) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle(appConfig.name).setVersion('1.0').addBearerAuth().build(),
    );
    SwaggerModule.setup(`${appConfig.apiPrefix}/docs`, app, document);
  }

  await app.listen(appConfig.port);
  app
    .get(Logger)
    .log(
      `${appConfig.name} listening on http://localhost:${appConfig.port}/${appConfig.apiPrefix}`,
      'Bootstrap',
    );
}

void bootstrap();
