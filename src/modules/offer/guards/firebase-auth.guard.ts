import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { type Request } from 'express';
import { checkHash, getFullUrl } from '@/utils/utils';

@Injectable()
export class CallBackGuard implements CanActivate {
  constructor(private configService: ConfigService) { }
  public async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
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