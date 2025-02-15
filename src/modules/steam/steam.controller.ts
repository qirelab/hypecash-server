import { Controller, Get, Req, Res, Query } from '@nestjs/common';
import { Request, Response } from 'express';
import { SteamService } from './steam.service';
import * as passport from 'passport';
import { admin } from '../auth/firebase-admin.module';
import { UserRecord } from 'firebase-admin/auth';
import { ConfigService } from '@nestjs/config';

@Controller('auth/steam')
export class SteamController {
  constructor(
    private readonly steamService: SteamService,
    private readonly configService: ConfigService,
  ) {
    this.steamService.setupSteamStrategy();
  }

  @Get('redirect')
  async redirectToSteam(@Req() req: Request, @Res() res: Response) {
    passport.authenticate('steam', { failureRedirect: '/fail' })(req, res);
  }

  @Get('callback')
  async handleSteamCallback(@Req() req: Request, @Res() res: Response) {
    passport.authenticate('steam', { failureRedirect: '/fail' }, async (err, user: UserRecord | undefined) => {
      const clientRealm = this.configService.get<string>('CLIENT_URI') ?? 'http://localhost:3000';
      if (err || !user) {
        res.redirect(`${clientRealm}/?token=failed`);
        return;
      }
      
      const token = await this.createFirebaseToken(user);
      res.redirect(`${clientRealm}/?token=${token}`);
    })(req, res);
  }

  private async createFirebaseToken(user: UserRecord): Promise<string> {
    const firebaseToken = await admin.auth().createCustomToken(user.uid);
    return firebaseToken;
  }
}
