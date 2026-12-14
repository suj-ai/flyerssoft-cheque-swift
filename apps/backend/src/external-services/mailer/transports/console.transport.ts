import { randomUUID } from 'node:crypto';
import type { PinoLogger } from 'nestjs-pino';
import type { MailMessage, MailResult, MailTransport } from '../mailer.types';

/** Development transport: logs the email instead of sending it. */
export class ConsoleMailTransport implements MailTransport {
  readonly name = 'console';

  constructor(private readonly logger: PinoLogger) {}

  async send(message: MailMessage & { from: string }): Promise<MailResult> {
    const id = randomUUID();
    this.logger.info(
      { mailId: id, to: message.to, subject: message.subject },
      'Email (console transport)',
    );
    return { id, provider: this.name };
  }
}
