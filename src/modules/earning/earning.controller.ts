import { Controller, Get, Query, UseGuards, Param, Req } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse } from '@nestjs/swagger';
import { CashoutService } from '@/modules/cashout/cashout.service';
import { BalanceTransactionService } from '@/modules/balanceTransaction/balanceTransaction.service';
import { BalanceChangeReasonEnum } from '@/modules/balanceTransaction/types/balanceTransaction.type';
import { QueryDto } from '../review/dtos/Query.dto';
import { FirebaseAuthGuard, ReqWithUser } from '../auth/guards/firebase-auth.guard';
import { UserService } from '../user/user.service';
import { UserOfferService } from '../userOffer/userOffer.service';
import { ReferralService } from '../referral/referral.service';
import { OfferStatusEnum } from '../userOffer/types/userOffer.type';
import { EarningStatistics } from './types/earning.type';
import { EarningService } from './earning.service';

@Controller('earnings')
export class EarningController {
  constructor(
    private readonly cashoutService: CashoutService,
    private readonly balanceTransactionService: BalanceTransactionService,
    private readonly userService: UserService,
    private readonly userOfferService: UserOfferService,
    private readonly referralService: ReferralService,
    private readonly earningService: EarningService,
  ) { }

  @Get()
  @ApiOperation({ summary: 'Get overall earning statistics' })
  @ApiResponse({
    status: 200,
    description: 'Returns average time to first cashout, total earnings, cashouts yesterday, and earnings yesterday',
    type: EarningStatistics,
  })
  async getStatistics(): Promise<EarningStatistics> {
    const averageTime = await this.cashoutService.getAverageTimeToFirstCashout();
    const averageEarningYesterday = await this.balanceTransactionService.getEarningsYesterday();
    const cashoutsYesterday = await this.cashoutService.getCashoutsCountYesterday();
    const total = await this.balanceTransactionService.getTotalEarnings();
    return {
      averageTime: averageTime,
      averageEarningYesterday: averageEarningYesterday,
      cashoutsYesterday: cashoutsYesterday,
      total: total,
    };
  }

  @Get('leaderboard')
  @UseGuards(FirebaseAuthGuard)
  @ApiOperation({ summary: 'Get overall earning statistics for leaderboard' })
  @ApiResponse({
    status: 200,
    description: 'Returns leaderboard data with user stats',
  })
  async getLeaderboard(
    @Req() req: ReqWithUser,
    @Query() query: QueryDto,
    @Query('isDaily') isDaily?: string,
  ) {
    const { limit, offset } = query;
    const daily = isDaily === 'true';
    const { uid } = req.user;

    let from: Date | undefined = undefined;
    let to: Date | undefined = undefined;

    if (daily) {
      const now = new Date();
      from = new Date(now);
      from.setHours(0, 0, 0, 0);
      to = new Date(now);
      to.setHours(23, 59, 59, 999);
    } else {
      const now = new Date();
      to = new Date(now);
      to.setHours(23, 59, 59, 999);
      from = new Date(now);
      from.setDate(1);
      from.setHours(0, 0, 0, 0);
    }

    const result = await this.balanceTransactionService.getTotalEarningsFromTasksCompleted(limit, offset, from, to);

    const dataWithPrizes = result.data.map((item, index) => {
      const position = index + 1;
      return {
        ...item,
        prize: this.earningService.calculatePrize(position, daily),
      };
    });
    const userEarnings = await this.balanceTransactionService.getTotalEarnedByUserUidBetweenDates({
      userUid: uid,
      startDate: from,
      endDate: to,
      reasons: [BalanceChangeReasonEnum.TaskCompleted],
    });

    let userPosition = 0;
    if (userEarnings > 0) {
      userPosition = await this.balanceTransactionService.getUserPositionInLeaderboard(uid, from, to);
    }

    return {
      ...result,
      data: dataWithPrizes,
      userStats: {
        totalEarnings: userEarnings,
        position: userPosition,
      },
    };
  }

  @Get('leaderboard/:uid')
  @UseGuards(FirebaseAuthGuard)
  @ApiOperation({ summary: 'Get leaderboard statistics for a specific user by UID' })
  @ApiParam({ name: 'uid', description: 'User UID' })
  @ApiResponse({ status: 200 })
  async getLeaderboardEntry(@Param('uid') uid: string) {
    const user = await this.userService.findOne(uid);
    const userOffers = await this.userOfferService.getUserEarningsOffers(uid, OfferStatusEnum.Completed);

    const totalEarnings = await this.balanceTransactionService.getTotalEarnedByUserUid(uid);
    const totalEarningsThirtyDaysAgo = await this.balanceTransactionService.getTotalEarnedByUserUidThirtyDaysAgo(uid);

    const countReferredUsers = await this.referralService.getCountReferredUsers(uid);

    return { user, userOffers, totalEarnings, totalEarningsThirtyDaysAgo, countReferredUsers };
  }
}
