import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { type Request } from 'express';
import { checkHash, getFullUrl } from '@/utils/utils';

@Injectable()
export class CallBackGuard implements CanActivate {
  constructor(private configService: ConfigService) { }
  public async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      // must deleted, only for test
      const isProd = this.configService.get<string>('NODE_ENV') === 'production';
      const isFeatureXEnable = this.configService.get<string>('FEATURE_X_ENABLED') === 'true';
      if(!isProd && isFeatureXEnable) {
        return true;
      }
      /////////
      const req = context.switchToHttp().getRequest<Request>();
      const url = req.originalUrl.split('?')[1];
      const secretKey = this.configService.get<string>('BITLABS_SECRET_KEY');
      if (!url || !secretKey || !checkHash(getFullUrl(req), secretKey)) {
        throw new Error('Invalid hash');
      }
      return true;
    } catch (error) {
      console.error(error);
      return false;
    }
  }
}