import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: nodemailer.Transporter | null;
  private readonly fromAddress: string | null;
  private readonly missingInfoMode: 'silent' | 'log-only';

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('MAIL_HOST');
    const port = this.configService.get<string>('MAIL_PORT');
    const user = this.configService.get<string>('MAIL_USERNAME');
    const pass = this.configService.get<string>('MAIL_PASSWORD');
    const secure = this.configService.get<boolean>('MAIL_SMTP_SECURE') || false;
    const fromAddress = this.configService.get<string>('MAIL_FROM_ADDRESS');
    const fromName = this.configService.get<string>('MAIL_FROM_NAME') || '';
    const missingInfo = this.configService.get<string>('MAIL_MISSING_INFO') || 'log-only';

    this.missingInfoMode = missingInfo === 'silent' ? 'silent' : 'log-only';

    if (!host || !port || !user || !pass || !fromAddress) {
      if (this.missingInfoMode === 'log-only') {
        this.logger.log('MAIL_* env vars not fully configured; MailService disabled.');
      }
      this.transporter = null;
      this.fromAddress = null;
      return;
    }

    this.transporter = nodemailer.createTransport({
      host,
      port: Number(port),
      secure: false,
      auth: { user, pass },
      tls: {
        ciphers: 'SSLv3',
        rejectUnauthorized: false,
      },
    });

    this.fromAddress = fromName ? `${fromName} <${fromAddress}>` : fromAddress;
  }

  async sendMail(options: { to: string; subject: string; text?: string; html?: string }) {
    if (!this.transporter || !this.fromAddress) {
      if (this.missingInfoMode === 'log-only') {
        this.logger.warn(`Skipped sending email to ${options.to} (mail not configured).`);
      }
      return;
    }

    try {
      await this.transporter.sendMail({
        from: this.fromAddress,
        to: options.to,
        subject: options.subject,
        text: options.text,
        html: options.html,
      });
      this.logger.log(`Sent email to ${options.to} (${options.subject})`);
    } catch (err) {
      this.logger.error(`Failed to send email to ${options.to}`, err as any);
    }
  }
}

