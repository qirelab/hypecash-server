import { Controller, Get, Inject, Post, Req, UseGuards, UseInterceptors } from '@nestjs/common';
import { CACHE_MANAGER, CacheInterceptor, CacheTTL } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { FirebaseAuthGuard, ReqWithUser } from '../auth/guards/firebase-auth.guard';
import { ReferralEarningService } from '../referralEarning/referralEarning.service';
import { ReferralService } from '../referral/referral.service';
import { UserService } from '../user/user.service';
import { ClaimReferralDto, LeaderboardUserDto, UserAffiliatesStatsDto, UserReferredDto } from './types/affiliates.type';
import { AffiliatesService } from './affiliates.service';
import { CacheInterceptorByUid, CacheInterceptorReferredByUid } from './CacheInterceptor/cacheInterceptor';

@Controller('affiliates')
export class AffiliatesController {
  constructor(
    private readonly referralEarningService: ReferralEarningService,
    private readonly affiliatesService: AffiliatesService,
    private readonly referralService: ReferralService,
    private readonly userService: UserService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) { }

  @Get('stats')
  @UseGuards(FirebaseAuthGuard)
  @UseInterceptors(CacheInterceptorByUid)
  @CacheTTL(10 * 60 * 1000)
  async getUserStats(@Req() req: ReqWithUser): Promise<UserAffiliatesStatsDto> {
    const { uid } = req.user;
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const last30days = await this.referralEarningService.calculateReferralEarnings(uid, thirtyDaysAgo);
    const total = await this.referralEarningService.calculateReferralEarnings(uid);
    const commission = await this.affiliatesService.getCommisionReferrerUserUid(uid);
    const countUserReffer = await this.referralService.getCountReferredUsers(uid);
    return {
      earnings: {
        total,
        commission,
        last30days,
      },
      countUserReffer,
    };
  }

  @Get()
  @UseGuards(FirebaseAuthGuard)
  @UseInterceptors(CacheInterceptorReferredByUid)
  @CacheTTL(10 * 60 * 1000)
  async getUserAffiliates(@Req() req: ReqWithUser): Promise<UserReferredDto[]> {
    const { uid } = req.user;
    return await this.affiliatesService.getReferralsWithOffers(uid);
  }

  @Get('leaderboard')
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(10 * 60 * 1000)
  async getLeaderboard(): Promise<LeaderboardUserDto[]> {
    const leaderboardData = await this.affiliatesService.getTopAffiliates();
    return leaderboardData;
  }

  @Post()
  @UseGuards(FirebaseAuthGuard)
  async claimReferralMoney(@Req() req: ReqWithUser): Promise<ClaimReferralDto> {
    const { uid } = req.user;
    const commission = await this.affiliatesService.getCommisionReferrerUserUid(uid);
    const user = await this.userService.findOne(uid);
    const claimedAmount = await this.affiliatesService.handleClaimMoney(uid, user.tier, commission);
    await this.cacheManager.del(`affiliates-stats-${uid}`);
    return {
      claimedAmount,
    };
  }
}
