import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { type Request } from 'express';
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
    const sessionCookie = request.cookies.session as string | undefined | null;

    if (!sessionCookie) return false;

    try {
      const decodedClaims = await admin.auth().verifySessionCookie(sessionCookie, true);
      if (!decodedClaims.email) return false;

      request.user = {
        email: decodedClaims.email,
        uid: decodedClaims.uid,
      };

      return true;
    } catch (error) {
      console.error(error);
      return false;
    }
  }
}

@Injectable()
export class FirebaseAuthGuardMe implements CanActivate {
  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<ReqWithUser>();
    const sessionCookie = request.cookies.session as string | undefined | null;

    if (!sessionCookie) {
      request.user = null;
      return true;
    };

    try {
      const decodedClaims = await admin.auth().verifySessionCookie(sessionCookie, true);
      if (!decodedClaims.email) return false;

      request.user = {
        email: decodedClaims.email,
        uid: decodedClaims.uid,
      };

      return true;
    } catch (error) {
      console.error(error);
      return false;
    }
  }
}