import { Global, Module } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import {
  externalServicesConfig,
  type ExternalServicesConfig,
} from '../configs/external-services.config';
import { MailerService } from './mailer/mailer.service';
import { MAIL_TRANSPORT, type MailTransport } from './mailer/mailer.types';
import { ConsoleMailTransport } from './mailer/transports/console.transport';
import { ResendMailTransport } from './mailer/transports/resend.transport';

/**
 * Home of every third-party integration. Global, so features inject e.g. MailerService directly.
 * To add a vendor: create `<vendor>/` with a service (and transports/clients), register it here, export it.
 */
@Global()
@Module({
  providers: [
    {
      provide: MAIL_TRANSPORT,
      inject: [externalServicesConfig.KEY, PinoLogger],
      useFactory: (config: ExternalServicesConfig, logger: PinoLogger): MailTransport => {
        logger.setContext('MailTransport');
        return config.mail.provider === 'resend' && config.mail.resendApiKey
          ? new ResendMailTransport(config.mail.resendApiKey, config.httpTimeoutMs, logger)
          : new ConsoleMailTransport(logger);
      },
    },
    MailerService,
  ],
  exports: [MailerService],
})
export class ExternalServicesModule {}
