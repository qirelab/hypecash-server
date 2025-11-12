import { BadRequestException, Controller, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { FirebaseAuthGuard, ReqWithUser } from '../auth/guards/firebase-auth.guard';
import { SevenDaysStreakService } from '../sevenDaysStreak/sevenDaysStreak.service';
import { BalanceTransactionService } from '../balanceTransaction/balanceTransaction.service';
import { BalanceChangeReasonEnum } from '../balanceTransaction/types/balanceTransaction.type';
import { DailyBonusLadderService } from '../dailyBonusLadder/dailyBonusLadder.service';
import { ClaimSevenDaysStreakDto, DailyBonusLadderResponse, SevenDaysStreakProgressResponce } from './types/rewards.type';

@Controller('rewards')
export class RewardsController {
  constructor(
    private readonly sevenDaysStreakService: SevenDaysStreakService,
    private readonly balanceTransactionService: BalanceTransactionService,
    private readonly dailyBonusLadderService: DailyBonusLadderService,
  ) { }

  @Get('/seven-days-streak')
  @UseGuards(FirebaseAuthGuard)
  async getSevenDaysStreakProgress(@Req() req: ReqWithUser): Promise<SevenDaysStreakProgressResponce> {
    const { uid } = req.user;
    const { day, balance, lastCompletedAt, earnedToday } = await this.sevenDaysStreakService.checkAndMarkCompleted(uid);
    return {
      day,
      balance,
      lastCompletedAt,
      earnedToday,
      serverTime: new Date().toISOString(),
    };
  }

  @Get('/daily-bonus-ladder')
  @UseGuards(FirebaseAuthGuard)
  @ApiOperation({ summary: 'Get Daily Bonus Ladder data and availability' })
  @ApiResponse({
    status: 200,
    description: 'Daily Bonus Ladder data and availability status',
    type: DailyBonusLadderResponse,
  })
  async getDailyBonusLadder(@Req() req: ReqWithUser): Promise<DailyBonusLadderResponse> {
    const { uid } = req.user;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const hasClaimedToday = await this.balanceTransactionService.hasTransactionInDateRange(
      uid,
      BalanceChangeReasonEnum.DailyBonusLadder,
      startOfToday,
      endOfToday,
    );

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const earnedLast7Days = await this.balanceTransactionService.getTotalEarnedByUserUidBetweenDates({
      userUid: uid,
      startDate: sevenDaysAgo,
    });

    const isAvailable = earnedLast7Days >= 1000;
    const dailyBonusLadder = await this.dailyBonusLadderService.getDailyBonusLadder();

    return {
      dailyBonusLadder,
      isAvailable,
      hasCashedOutToday: hasClaimedToday,
    };
  }

  @Post('/seven-days-streak')
  @UseGuards(FirebaseAuthGuard)
  async claimMoney(@Req() req: ReqWithUser): Promise<ClaimSevenDaysStreakDto> {
    const { uid } = req.user;
    const claimedAmount = await this.sevenDaysStreakService.handleClaimMoney(uid);
    return {
      claimedAmount,
    };
  }

  @Get('/seven-days-streak/test')
  @UseGuards(FirebaseAuthGuard)
  async testSevenDaysStreakAction(
    @Req() req: ReqWithUser,
    @Query('action') action: 'reset' | 'next' | 'complete',
  ) {
    const { uid } = req.user;

    switch (action) {
      case 'reset':
        return this.sevenDaysStreakService.testReset(uid);

      case 'next':
        return this.sevenDaysStreakService.forceNextDay(uid);

      case 'complete':
        return this.sevenDaysStreakService.complete(uid);

      default:
        throw new BadRequestException(`Unknown action "${action}"`);
    }
  }

}
