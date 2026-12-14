export interface MailMessage {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
}

export interface MailResult {
  id: string;
  provider: string;
}

/** Every mail provider implements this; MailerService picks one from config. */
export interface MailTransport {
  readonly name: string;
  send(message: MailMessage & { from: string }): Promise<MailResult>;
}

export const MAIL_TRANSPORT = Symbol('MAIL_TRANSPORT');
