import { Controller, Get, Req, Res } from '@nestjs/common';
import { Request, Response } from 'express';
import passport from 'passport';
import { UserRecord } from 'firebase-admin/auth';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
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
  @ApiOperation({ summary: 'Redirect user to Steam for authentication' })
  @ApiResponse({
    status: 302,
    description: 'Redirects to Steam login page',
  })
  async redirectToSteam(@Req() req: Request, @Res() res: Response) {
    passport.authenticate('steam', { failureRedirect: '/fail' })(req, res);
  }

  @Get('callback')
  @ApiOperation({ summary: 'Steam OAuth callback handler' })
  @ApiResponse({
    status: 302,
    description: 'Redirects to frontend with Firebase token or failure flag',
  })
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
