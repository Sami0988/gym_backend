import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

export interface MailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter | null = null;
  private readonly from: string;
  private readonly enabled: boolean;

  constructor(config: ConfigService) {
    this.enabled = config.get<boolean>('app.smtp.enabled') ?? false;
    this.from = config.get<string>('app.smtp.from') ?? 'noreply@gym.local';
    if (this.enabled) {
      this.transporter = nodemailer.createTransport({
        host: config.get<string>('app.smtp.host'),
        port: config.get<number>('app.smtp.port') ?? 587,
        secure: config.get<boolean>('app.smtp.secure') ?? false,
        auth:
          config.get<string>('app.smtp.user') &&
          config.get<string>('app.smtp.pass')
            ? {
                user: config.get<string>('app.smtp.user') as string,
                pass: config.get<string>('app.smtp.pass') as string,
              }
            : undefined,
      });
      this.logger.log('SMTP transport initialized');
    } else {
      this.logger.warn(
        'SMTP disabled — notifications will be logged to console only',
      );
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  async send(options: MailOptions): Promise<boolean> {
    if (!this.transporter) {
      this.logger.log(
        `[mail:dev] to=${options.to} subject="${options.subject}" body=${options.text}`,
      );
      return true;
    }
    try {
      await this.transporter.sendMail({
        from: this.from,
        to: options.to,
        subject: options.subject,
        text: options.text,
        html: options.html,
      });
      return true;
    } catch (err) {
      this.logger.error(`Failed to send mail to ${options.to}`, err as Error);
      return false;
    }
  }
}
