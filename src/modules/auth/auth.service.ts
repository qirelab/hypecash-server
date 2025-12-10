import { BadRequestException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { TsRestException } from '@ts-rest/nest';
import * as geoip from 'geoip-lite';
import { DecodedIdToken } from 'firebase-admin/lib/auth';
import { UserService } from '@/modules/user/user.service';
import { User } from '@/modules/user/entities/user.entity';
import { authContract } from '@/api-contracts';
import { ReferralService } from '../referral/referral.service';
import { admin } from './firebase-admin.module';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly userService: UserService,
    private readonly referralService: ReferralService,
  ) { }

  public async verifyAndUpsertUser(
    accessToken: string,
    ip: string,
    referral: string | null,
  ): Promise<{
    decodedToken: DecodedIdToken;
    userInfo: User;
  }> {
    const decodedToken = await admin.auth().verifyIdToken(accessToken);
    const lookup = geoip.lookup(ip);
    const avatar = this.getAvatarSize(decodedToken.picture, decodedToken.firebase.sign_in_provider);
    let userInfo = await this.userService.findOne(decodedToken.uid);
    if (!userInfo) {
      userInfo = await this.userService.create({
        uid: decodedToken.uid,
        email: decodedToken.email,
        name: decodedToken.name || decodedToken.email.split('@')[0],
        prevLoginAt: new Date(),
        avatarUrl: avatar,
        createdAt: new Date(),
        signUpCountryCode: lookup?.country || 'BY',
        referralLink: `${decodedToken.uid}`,
        private: false,
        balance: 0,
        tier: 1,
        promoEmailsOn: true,
      });
      if (referral) {
        const referrerUser = await this.userService.findOneByReferralLink(referral);
        if (referrerUser && referrerUser.uid !== userInfo.uid) {
          await this.referralService.createReferral(referrerUser.uid, userInfo.uid);
        }
      }
    } else {
      userInfo = await this.userService.update(userInfo.uid, {
        prevLoginAt: new Date(),
        avatarUrl: avatar || userInfo.avatarUrl,
      });
    }

    return {
      decodedToken: decodedToken,
      userInfo,
    };
  }

  public async createSessionCookie(accessToken: string): Promise<{
    sessionCookie: string;
    expiresIn: number;
  }> {
    const expiresIn = 60 * 60 * 24 * 5 * 1000; // 5 days
    const sessionCookie = await admin.auth().createSessionCookie(accessToken, {
      expiresIn,
    });

    return { sessionCookie, expiresIn };
  }

  public async getUserInfo(uid: string): Promise<User> {
    const userInfo = await this.userService.findOne(uid);
    if (!userInfo) {
      throw new TsRestException(authContract.me, {
        body: {
          message: 'User not found',
        },
        status: 404,
      });
    }

    return userInfo;
  }

  public async createFirebaseToken(uid: string): Promise<string> {
    const firebaseToken = await admin.auth().createCustomToken(uid);
    return firebaseToken;
  }

  public async revokeToken(sessionCookie: string): Promise<void> {
    try {
      const decodedClaims = await admin.auth().verifySessionCookie(sessionCookie, true);
      await admin.auth().revokeRefreshTokens(decodedClaims.sub);
    } catch (error) {
      if (error instanceof Error) {
        throw new TsRestException(authContract.logout, {
          body: {
            message: 'You\'re not authorized to access this resource',
          },
          status: HttpStatus.UNAUTHORIZED,
        });
      }
      this.logger.error(`Error revoking token: ${error}`);
      throw new TsRestException(authContract.logout, {
        body: {
          message: 'Error revoking token',
        },
        status: 500,
      });
    }
  }

  async generateEmailVerificationLink(email: string): Promise<string> {
    const actionCodeSettings = {
      url: `${process.env.CLIENT_URI.split(',')[0]}/profile?emailverified=true`,
    };
    return await admin.auth().generateEmailVerificationLink(email, actionCodeSettings);
  }

  async generatePasswordResetLink(email: string, locale?: string): Promise<string> {
    const baseUrl = process.env.CLIENT_URI.split(',')[0];
    const actionCodeSettings = {
      url: locale ? `${baseUrl}/${locale}` : baseUrl,
    };
    let link = await admin.auth().generatePasswordResetLink(email, actionCodeSettings);

    if (locale) {
      const url = new URL(link);
      url.pathname = `/${locale}${url.pathname}`;
      url.searchParams.delete('lang');
      link = url.toString();
    }

    return link;
  }

  async checkCaptchaToken(token: string): Promise<void> {
    if (!token) {
      throw new BadRequestException('reCAPTCHA check failed');
    }
    const response = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        secret: process.env.RECAPTCHA_SECRET_KEY,
        response: token,
      }).toString(),
    });
    const data = await response.json();
    if (!data.success) {
      throw new BadRequestException('reCAPTCHA check failed');
    }
  }

  public getAvatarSize(url: string, provider: string) {
    if (provider === 'google.com') {
      return url.replace(/=s\d+-c$/, '=s150-c');
    }
    return url;
  }
}
