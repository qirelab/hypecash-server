import { CacheInterceptor } from '@nestjs/cache-manager';
import {
  ExecutionContext,
  Injectable,
} from '@nestjs/common';

@Injectable()
export class CacheInterceptorByUid extends CacheInterceptor {
  trackBy(context: ExecutionContext): string | undefined {
    const request = context.switchToHttp().getRequest();
    const uid = request.user?.uid || 'anonymous';
    return `affiliates-stats-${uid}`;
  }
}

@Injectable()
export class CacheInterceptorReferredByUid extends CacheInterceptor {
  trackBy(context: ExecutionContext): string | undefined {
    const request = context.switchToHttp().getRequest();
    const uid = request.user?.uid || 'anonymous';
    return `affiliates-referred-${uid}`;
  }
}

@Injectable()
export class CacheInterceptorLeaderboardUser extends CacheInterceptor {
  trackBy(context: ExecutionContext): string | undefined {
    const request = context.switchToHttp().getRequest();
    return `affiliates-leaderboard-${request.params.uid}`;
  }
}
