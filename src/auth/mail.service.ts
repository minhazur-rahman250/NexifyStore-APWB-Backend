import { Inject, Injectable, Logger } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import type { Config } from '../common/config.js';

/** Sends email only when SMTP_URL is set. A mail problem never stops a sign-up. */
@Injectable()
export class MailService {
  private readonly log = new Logger(MailService.name);
  private readonly transport?: Transporter;
  constructor(@Inject('CONFIG') private readonly config: Config) {
    if (config.smtpUrl) this.transport = createTransport(config.smtpUrl);
  }

  welcome(to: string, name: string, waits: boolean) {
    const next = waits
      ? 'An administrator will check your account before you can sign in.'
      : 'You can sign in now.';
    this.transport
      ?.sendMail({
        from: this.config.mailFrom,
        to,
        subject: 'Welcome to NexifyStore',
        text: `Hello ${name},\n\nYour NexifyStore account is ready. ${next}`,
      })
      .catch((e: Error) => this.log.warn(`Welcome email failed: ${e.message}`));
  }
}
