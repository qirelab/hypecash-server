import { BadRequestException, Controller, Get, HttpStatus, Ip, Logger, Req, Res, UseGuards } from '@nestjs/common';
import { TsRestException, tsRestHandler, TsRestHandler } from '@ts-rest/nest';
import { type Response } from 'express';
import { RealIP } from 'nestjs-real-ip';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { APP_CONSTANTS } from '@/constants';
import { RequestsLogsService } from '@/modules/requestsLogs/requestsLogs.service';
import { authContract } from '@/api-contracts';
import { FirebaseAuthGuard, FirebaseAuthGuardMe, ReqWithUser } from './guards/firebase-auth.guard';
import { admin } from './firebase-admin.module';
import { AuthService } from './auth.service';


@Controller()
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly authService: AuthService,
    private readonly requestsLogsService: RequestsLogsService,
  ) { }

  @TsRestHandler(authContract.login)
  @ApiOperation({ summary: 'Login and set session cookie' })
  @ApiResponse({
    status: 200,
    description: 'Successful login, sets session cookie',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid token',
  })
  public async login(@Res({ passthrough: true }) res: Response, @RealIP() ip: string) {
    return tsRestHandler(authContract.login, async ({ headers, body }) => {
      const accessToken = headers.authorization.replace('Bearer ', '');
      const { referral } = body;
      try {
        const { userInfo } = await this.authService.verifyAndUpsertUser(accessToken, ip, referral);
        const { sessionCookie, expiresIn } = await this.authService.createSessionCookie(accessToken);
        const { emailVerified } = await admin.auth().getUser(userInfo.uid);
        res.cookie('session', sessionCookie, {
          maxAge: expiresIn,
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
          domain: process.env.NODE_ENV === 'production' ? '.hypecash.com' : undefined,
        });

        return {
          status: HttpStatus.OK,
          body: {
            ...userInfo,
            emailVerified,
            statistic: {
              earnings: {
                earning: userInfo.balance,
                referral: 0,
                last30days: 0,
              },
              countUserReffer: 0,
              countCompletedOffers: 0,
            },
          },
        };
      } catch (error) {
        if (error instanceof Error) {
          console.log(error);
          return {
            status: HttpStatus.UNAUTHORIZED,
            body: {
              message: 'You\'re not authorized to access this resource',
            },
          };
        }

        this.logger.error(error);
        return {
          status: 500,
          body: {
            message: error.message,
          },
        };
      }
    });
  }

  @TsRestHandler(authContract.me)
  @ApiOperation({ summary: 'Get authenticated user data' })
  @ApiResponse({
    status: 200,
    description: 'Returns user data if authenticated',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - token missing or invalid',
  })
  @UseGuards(FirebaseAuthGuardMe)
  public async me(@Req() req: ReqWithUser) {
    return tsRestHandler(authContract.me, async () => {
      try {
        if (!req.user) {
          return {
            status: HttpStatus.OK,
            body: {
              user: null,
              message: 'Authorization is required',
            },
          };
        }
        const { emailVerified } = await admin.auth().getUser(req.user.uid);

        return {
          status: HttpStatus.OK,
          body: {
            user: {
              ...(await this.authService.getUserInfo(req.user.uid)),
              emailVerified,
            },
            message: 'User data retrieved successfully',
          },
        };
      } catch (error) {
        if (error instanceof TsRestException) throw error;

        this.logger.error(`Error at /me: ${error}`);

        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          body: {
            message: 'Internal server error',
          },
        };
      }
    });
  }

  @TsRestHandler(authContract.logout)
  @ApiOperation({ summary: 'Logout and clear session cookie' })
  @ApiResponse({
    status: 200,
    description: 'Successfully logged out',
  })
  @UseGuards(FirebaseAuthGuard)
  public async logout(@Req() req: ReqWithUser, @Res({ passthrough: true }) res: Response) {
    return tsRestHandler(authContract.logout, async () => {
      try {
        await this.authService.revokeToken(req.cookies.session);
        res.clearCookie('session', {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
          domain: process.env.NODE_ENV === 'production' ? '.hypecash.com' : undefined,
        });
        return {
          status: HttpStatus.OK,
          body: null,
        };
      } catch (error) {
        if (error instanceof TsRestException) throw error;
        this.logger.error(`Error at /logout: ${error}`);
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          body: {
            message: 'Internal server error',
          },
        };
      }
    });
  }

  @Get('auth/sign-up')
  @ApiOperation({ summary: 'Check sign-up rate limit' })
  @ApiResponse({
    status: 200,
    description: 'Allowed to proceed with sign-up',
    schema: {
      example: { message: 'Reset password email sent' },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Rate limit exceeded',
    schema: {
      example: { message: 'Please wait a few seconds before attempting to register again.' },
    },
  })
  async signUp(@Ip() ip: string) {
    const check = await this.requestsLogsService.checkRequestRateLimit(ip, APP_CONSTANTS.SIGN_IN_INTERVAL);
    if (!check) {
      throw new BadRequestException('Please wait a few seconds before attempting to register again.');
    }
    return { message: 'Reset password email sent' };
  }
}
