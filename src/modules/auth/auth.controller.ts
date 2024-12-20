import {
  Controller,
  HttpStatus,
  Logger,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { TsRestException, tsRestHandler, TsRestHandler } from '@ts-rest/nest';
import { authContract } from 'src/api-contracts';
import { FirebaseAuthGuard, ReqWithUser } from './guards/firebase-auth.guard';
import { type Response } from 'express';

@Controller()
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(private readonly authService: AuthService) {}

  @TsRestHandler(authContract.login)
  public async login(@Res({ passthrough: true }) res: Response) {
    return tsRestHandler(authContract.login, async ({ headers }) => {
      const accessToken = headers.authorization.replace('Bearer ', '');

      try {
        const { userInfo } =
          await this.authService.verifyAndUpsertUser(accessToken);
        const { sessionCookie, expiresIn } =
          await this.authService.createSessionCookie(accessToken);

        res.cookie('session', sessionCookie, {
          maxAge: expiresIn,
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        });

        return {
          status: HttpStatus.OK,
          body: userInfo,
        };
      } catch (error) {
        if (error instanceof Error) {
          console.log(error);
          return {
            status: HttpStatus.UNAUTHORIZED,
            body: {
              message: "You're not authorized to access this resource",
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
  @UseGuards(FirebaseAuthGuard)
  public async me(@Req() req: ReqWithUser) {
    return tsRestHandler(authContract.me, async () => {
      try {
        return {
          status: HttpStatus.OK,
          body: await this.authService.getUserInfo(req.user.uid),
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
  @UseGuards(FirebaseAuthGuard)
  public async logout(
    @Req() req: ReqWithUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    return tsRestHandler(authContract.logout, async () => {
      try {
        await this.authService.revokeToken(req.cookies.session);
        res.clearCookie('session');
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
}
