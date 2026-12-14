import type { PinoLogger } from 'nestjs-pino';
import { HttpClient } from '../../http/http-client';
import type { MailMessage, MailResult, MailTransport } from '../mailer.types';

/** Sends through the Resend REST API (https://resend.com/docs/api-reference/emails/send-email). */
export class ResendMailTransport implements MailTransport {
  readonly name = 'resend';
  private readonly http: HttpClient;

  constructor(apiKey: string, timeoutMs: number, logger: PinoLogger) {
    this.http = new HttpClient({
      service: this.name,
      baseUrl: 'https://api.resend.com',
      timeoutMs,
      headers: { Authorization: `Bearer ${apiKey}` },
      logger,
    });
  }

  async send(message: MailMessage & { from: string }): Promise<MailResult> {
    const result = await this.http.request<{ id: string }>('/emails', {
      method: 'POST',
      body: {
        from: message.from,
        to: Array.isArray(message.to) ? message.to : [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
      },
    });
    return { id: result.id, provider: this.name };
  }
}
