import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { type Request } from 'express';

@Injectable()
export class NotikIdsGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) { }

  public canActivate(context: ExecutionContext): boolean {
    try {
      const req = context.switchToHttp().getRequest<Request>();
      const { pub_id, app_id } = req.query;

      const expectedPubId = process.env.NOTIK_PUB_ID;
      const expectedAppId = process.env.NOTIK_APP_ID;

      if (!expectedPubId || !expectedAppId) {
        throw new Error('Missing NOTIK_PUB_ID or NOTIK_APP_ID env');
      }

      if (pub_id !== expectedPubId || app_id !== expectedAppId) {
        throw new Error('Invalid pub_id/app_id');
      }

      return true;
    } catch (error) {
      console.error(error);
      return false;
    }
  }
}


