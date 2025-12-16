import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { type Request, type Response } from 'express';
import { admin } from '../firebase-admin.module';

export type ReqWithUser = Request & {
  user: {
    uid: string;
    email: string;
  };
  token: string;
};

@Injectable()
export class FirebaseAuthGuard implements CanActivate {
  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<ReqWithUser>();
    const response = context.switchToHttp().getResponse<Response>();
    const sessionCookie = request.cookies.session as string | undefined | null;

    if (!sessionCookie) {
      throw new UnauthorizedException('Session cookie is missing');
    }

    try {
      const decodedClaims = await admin.auth().verifySessionCookie(sessionCookie, true);
      if (!decodedClaims.email) {
        response.clearCookie('session', {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
          domain: process.env.NODE_ENV === 'production' ? '.hypecash.com' : undefined,
        });
        throw new UnauthorizedException('Invalid session token');
      }

      request.user = {
        email: decodedClaims.email,
        uid: decodedClaims.uid,
      };

      return true;
    } catch (error) {
      console.error(error);
      response.clearCookie('session', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        domain: process.env.NODE_ENV === 'production' ? '.hypecash.com' : undefined,
      });
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Session token expired or invalid');
    }
  }
}

@Injectable()
export class FirebaseAuthGuardMe implements CanActivate {
  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<ReqWithUser>();
    const response = context.switchToHttp().getResponse<Response>();
    const sessionCookie = request.cookies.session as string | undefined | null;
    if (!sessionCookie) {
      request.user = null;
      return true;
    }

    try {
      const decodedClaims = await admin.auth().verifySessionCookie(sessionCookie, true);
      if (!decodedClaims.email) {
        response.clearCookie('session', {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
          domain: process.env.NODE_ENV === 'production' ? '.hypecash.com' : undefined,
        });
        request.user = null;
        return true;
      }

      request.user = {
        email: decodedClaims.email,
        uid: decodedClaims.uid,
      };

      return true;
    } catch (error) {
      console.error(error);
      response.clearCookie('session', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        domain: process.env.NODE_ENV === 'production' ? '.hypecash.com' : undefined,
      });
      // Для /me эндпоинта просто устанавливаем user в null вместо выбрасывания исключения
      request.user = null;
      return true;
    }
  }
}

@Injectable()
export class BearerAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const authHeader: string | undefined = request.headers['authorization'];

    if (!authHeader) {
      throw new UnauthorizedException('Authorization header is missing');
    }

    if (!authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Authorization header must start with Bearer');
    }

    return true;
  }
}