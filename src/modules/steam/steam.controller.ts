import { Controller, Get, Req, Res } from '@nestjs/common';
import { Request, Response } from 'express';
import passport from 'passport';
import { UserRecord } from 'firebase-admin/auth';
import { ConfigService } from '@nestjs/config';
import { SteamService } from '@/modules/steam/steam.service';
import { AuthService } from '@/modules/auth/auth.service';

@Controller('auth/steam')
export class SteamController {
  constructor(
    private readonly steamService: SteamService,
    private readonly configService: ConfigService,
    private readonly authService: AuthService,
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

      const token = await this.authService.createFirebaseToken(user.uid);
      res.redirect(`${clientRealm}/?token=${token}`);
    })(req, res);
  }
}
