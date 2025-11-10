import { Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';

@Injectable()
export class EmailService {
  private readonly domain: string;
  constructor(private readonly mailerService: MailerService) {
    this.domain = process.env.SERVER_DEFAULT_URI;
  }

  async sendVerificationEmail(email: string, verificationLink: string) {
    await this.mailerService.sendMail({
      subject: 'Email Verification - HypeCash',
      to: email,
      template: './email-verification',
      context: {
        verificationLink,
        logoUrl: `${this.domain}/public/logo.png`,
        starsUrl: `${this.domain}/public/stars.png`,
        trustpilotUrl: `${this.domain}/public/trustpilot.png`,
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
        logoUrl: `${this.domain}/public/logo.png`,
        starsUrl: `${this.domain}/public/stars.png`,
        trustpilotUrl: `${this.domain}/public/trustpilot.png`,
      },
    });
  }

  async sendGiftCardEmail(
    email: string,
    brandName: string,
    amount: number,
    cardNumber?: string,
    pin?: string,
    username?: string,
    currencyCode?: string,
  ) {
    await this.mailerService.sendMail({
      subject: `Your ${brandName} Gift Card - HypeCash`,
      to: email,
      template: './gift-card',
      context: {
        username: username || email,
        brandName,
        amount,
        cardNumber,
        pin,
        currencyCode,
        logoUrl: `${this.domain}/public/logo.png`,
        starsUrl: `${this.domain}/public/stars.png`,
        trustpilotUrl: `${this.domain}/public/trustpilot.png`,
      },
    });
  }
}
