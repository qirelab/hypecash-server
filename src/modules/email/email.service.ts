import { Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';

@Injectable()
export class EmailService {
  constructor(private readonly mailerService: MailerService) { }

  async sendVerificationEmail(email: string, verificationLink: string) {
    await this.mailerService.sendMail({
      subject: 'Email Verification - HypeCash',
      to: email,
      template: './email-verification',
      context: {
        verificationLink,
      },
    });
  }

  async sendResetPasswordEmail(email: string, resetLink: string, username: string) {
    await this.mailerService.sendMail({
      subject: 'Email Reset Password - HypeCash',
      to: email,
      template: './email-reset-password',
      context: {
        resetLink,
        username,
      },
    });
  }
}
