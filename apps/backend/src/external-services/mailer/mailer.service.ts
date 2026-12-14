import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import {
  externalServicesConfig,
  type ExternalServicesConfig,
} from '../../configs/external-services.config';
import {
  MAIL_TRANSPORT,
  type MailMessage,
  type MailResult,
  type MailTransport,
} from './mailer.types';

/**
 * The only way features send email. Features depend on this service, never on a vendor SDK.
 * Failures are logged and rethrown as EXTERNAL_SERVICE_ERROR by the transport.
 */
@Injectable()
export class MailerService {
  constructor(
    @Inject(MAIL_TRANSPORT) private readonly transport: MailTransport,
    @Inject(externalServicesConfig.KEY) private readonly config: ExternalServicesConfig,
    @InjectPinoLogger(MailerService.name) private readonly logger: PinoLogger,
  ) {}

  async send(message: MailMessage): Promise<MailResult> {
    const result = await this.transport.send({ ...message, from: this.config.mail.from });
    this.logger.debug({ mailId: result.id, provider: result.provider }, 'Email sent');
    return result;
  }

  /** Fire-and-forget variant for non-critical mail: never fails the calling request. */
  sendInBackground(message: MailMessage): void {
    this.send(message).catch((err: unknown) =>
      this.logger.error({ err }, 'Background email failed'),
    );
  }
}
