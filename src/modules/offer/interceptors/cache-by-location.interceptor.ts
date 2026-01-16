import { CacheInterceptor } from '@nestjs/cache-manager';
import {
  ExecutionContext,
  Injectable,
} from '@nestjs/common';
import * as geoip from 'geoip-lite';

@Injectable()
export class CacheByLocationInterceptor extends CacheInterceptor {
  trackBy(context: ExecutionContext): string | undefined {
    const request = context.switchToHttp().getRequest();
    const ip = request.ip || request.connection?.remoteAddress || 'unknown';
    const country = geoip.lookup(ip)?.country || 'BY';

    const query = request.query || {};
    const queryKey = JSON.stringify({
      offset: query.offset || 0,
      limit: query.limit || 10,
      type: query.type || null,
      platform: query.platform || null,
      search: query.search || null,
      sort: query.sort || null,
      includeExpired: query.includeExpired || false,
    });
    return `offers-${country}-${Buffer.from(queryKey).toString('base64')}`;
  }
}

