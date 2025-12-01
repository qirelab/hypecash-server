import {
  Controller, Get, Inject,
  Post, Req, UseGuards, UseInterceptors,
  Query, NotFoundException, Param, UsePipes, ValidationPipe,
} from '@nestjs/common';
import { CACHE_MANAGER, CacheInterceptor, CacheTTL } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { ApiOperation, ApiParam, ApiResponse } from '@nestjs/swagger';
import { FirebaseAuthGuard, ReqWithUser } from '../auth/guards/firebase-auth.guard';
import { ReferralEarningService } from '../referralEarning/referralEarning.service';
import { ReferralService } from '../referral/referral.service';
import { UserService } from '../user/user.service';
import { UserOfferService } from '../userOffer/userOffer.service';
import { BalanceTransactionService } from '../balanceTransaction/balanceTransaction.service';
import {
  ClaimReferralDto,
  LeaderboardUserDto,
  UserAffiliatesStatsDto,
  UserReferredDto,
  ChartEarningDto,
  ChartQueryDto,
  LeaderboardEntryResponseDto,
  LeaderboardUserProfileDto,
  ReferrerUserPublicDto,
} from './types/affiliates.type';
import { AffiliatesService } from './affiliates.service';
import {
  CacheInterceptorByUid, CacheInterceptorLeaderboardUser,
  CacheInterceptorReferredByUid,
} from './CacheInterceptor/cacheInterceptor';
import { QueryDto } from './dtos/Query.dto';

@Controller('affiliates')
export class AffiliatesController {
  constructor(
    private readonly referralEarningService: ReferralEarningService,
    private readonly affiliatesService: AffiliatesService,
    private readonly referralService: ReferralService,
    private readonly userOfferService: UserOfferService,
    private readonly balanceTransactionService: BalanceTransactionService,
    private readonly userService: UserService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) { }

  @Get('stats')
  @UseGuards(FirebaseAuthGuard)
  @UseInterceptors(CacheInterceptorByUid)
  @CacheTTL(10 * 60 * 1000)
  @ApiOperation({ summary: 'Get affiliate statistics for the current user' })
  @ApiResponse({ status: 200, type: UserAffiliatesStatsDto })
  async getUserStats(@Req() req: ReqWithUser): Promise<UserAffiliatesStatsDto> {
    const { uid } = req.user;
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const user = await this.userService.findOne(uid);
    const last30daysEarned = await this.referralEarningService.calculateReferralEarnings(uid, thirtyDaysAgo);
    const totalEarned = await this.referralEarningService.calculateReferralEarnings(uid);
    const totalClaimed = await this.balanceTransactionService.calculateReferralClaims(uid);
    const last30daysClaimed = await this.balanceTransactionService.calculateReferralClaimsBetweenDates(
      uid,
      thirtyDaysAgo,
    );
    await this.affiliatesService.checkTier(uid, user.tier, totalEarned, last30daysEarned);
    const commission = await this.affiliatesService.getCommisionReferrerUserUid(uid);
    const commissionLast30days = await this.affiliatesService.getCommisionReferrerUserUidLast30Days(uid);
    const countUserReffer = await this.referralService.getCountReferredUsers(uid);
    return {
      earnings: {
        total: totalClaimed < 0 ? 0 : totalClaimed,
        commission,
        last30days: last30daysClaimed < 0 ? 0 : last30daysClaimed,
        commissionLast30days,
      },
      countUserReffer,
    };
  }

  @Get()
  @UseGuards(FirebaseAuthGuard)
  @UseInterceptors(CacheInterceptorReferredByUid)
  @CacheTTL(10 * 60 * 1000)
  @UsePipes(new ValidationPipe({ transform: true }))
  @ApiOperation({ summary: 'Get list of users referred by the current user' })
  @ApiResponse({ status: 200 })
  async getUserAffiliates(
    @Req() req: ReqWithUser,
    @Query() query: QueryDto,
  ): Promise<{
    meta: { total: number; offset: number; limit: number };
    data: UserReferredDto[];
  }> {
    const { uid } = req.user;
    const { limit, offset } = query;
    return await this.affiliatesService.getReferralsWithOffers(uid, limit, offset);
  }

  @Get('leaderboard/:uid')
  @UseGuards(FirebaseAuthGuard)
  @UseInterceptors(CacheInterceptorLeaderboardUser)
  @CacheTTL(10 * 60 * 1000)
  @ApiOperation({ summary: 'Get leaderboard statistics for a specific user by UID' })
  @ApiParam({ name: 'uid', description: 'User UID' })
  @ApiResponse({ status: 200, type: LeaderboardEntryResponseDto })
  async getUserReferralEarnings(@Param() { uid }: { uid: string }): Promise<LeaderboardEntryResponseDto> {
    const user = await this.userService.findOne(uid);
    if (!user) {
      throw new NotFoundException(`User not found`);
    }

    let referrerUser: ReferrerUserPublicDto | null = null;
    const leaderboardUser: LeaderboardUserProfileDto = {
      avatarUrl: user.avatarUrl,
      name: user.name,
      statistic: null,
    };

    if (!user.private) {
      const totalEarned = await this.balanceTransactionService.calculateReferralClaims(uid);
      const countCompletedOffers = await this.userOfferService.getCompletedUserOfferCountByUserUid(uid);

      leaderboardUser.statistic = {
        totalEarned: totalEarned < 0 ? 0 : totalEarned,
        countCompletedOffers,
      };

      const referrerRecord = await this.referralService.findByReferredUserUid(uid);
      if (referrerRecord) {
        const referrer = await this.userService.findOne(referrerRecord.referrerUserUid);
        if (referrer) {
          referrerUser = {
            avatarUrl: referrer.avatarUrl,
            email: referrer.email,
          };
        }
      }
    }

    return {
      isPrivate: user.private,
      leaderboardUser,
      referrerUser,
    };
  }

  @Get('leaderboard')
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(10 * 60 * 1000)
  @ApiOperation({ summary: 'Get leaderboard of top affiliates' })
  @ApiResponse({ status: 200, type: [LeaderboardUserDto] })
  async getLeaderboard(): Promise<LeaderboardUserDto[]> {
    const leaderboardData = await this.affiliatesService.getTopAffiliates();
    return leaderboardData;
  }

  @Get('chart')
  @ApiResponse({
    status: 200,
    description: 'Chart earnings data retrieved successfully',
    type: [ChartEarningDto],
  })
  @UseGuards(FirebaseAuthGuard)
  async getChartEarnings(@Req() req: ReqWithUser, @Query() query: ChartQueryDto): Promise<ChartEarningDto[]> {
    const { uid } = req.user;
    const lastDays = query.lastdays || 30;
    return await this.referralEarningService.getChartEarnings(uid, lastDays);
  }

  @Post()
  @UseGuards(FirebaseAuthGuard)
  @ApiOperation({ summary: 'Claim referral earnings for the current user' })
  @ApiResponse({ status: 200, type: ClaimReferralDto })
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
