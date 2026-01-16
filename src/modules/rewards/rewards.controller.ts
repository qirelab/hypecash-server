import {
  BadRequestException, Body, Controller,
  Get, Post, Query, Req, UseGuards, UsePipes, ValidationPipe,
} from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { FirebaseAuthGuard, ReqWithUser } from '../auth/guards/firebase-auth.guard';
import { SevenDaysStreakService } from '../sevenDaysStreak/sevenDaysStreak.service';
import { BalanceTransactionService } from '../balanceTransaction/balanceTransaction.service';
import {
  BalanceChangeReasonEnum,
  BalanceChangeTypeEnum,
} from '../balanceTransaction/types/balanceTransaction.type';
import { DailyBonusLadderService } from '../dailyBonusLadder/dailyBonusLadder.service';
import { UserService } from '../user/user.service';
import { BalanceTransaction } from '../balanceTransaction/entities/balanceTransaction.entity';
import { QueryDto } from '../review/dtos/Query.dto';
import {
  ClaimSevenDaysStreakDto, DailyBonusLadderResponse,
  SevenDaysStreakProgressResponce, ClaimDailyBonusLadderDto,
  ClaimDailyBonusLadderResponse, DailyBonusLadderAction,
} from './types/rewards.type';

@Controller('rewards')
export class RewardsController {
  constructor(
    private readonly sevenDaysStreakService: SevenDaysStreakService,
    private readonly balanceTransactionService: BalanceTransactionService,
    private readonly dailyBonusLadderService: DailyBonusLadderService,
    private readonly userService: UserService,
    @InjectDataSource('postgres')
    private dataSource: DataSource,
  ) { }

  @Get()
  @UseGuards(FirebaseAuthGuard)
  @UsePipes(new ValidationPipe({ transform: true }))
  @ApiOperation({ summary: 'Get user rewards with pagination' })
  @ApiResponse({ status: 200, description: 'Returns paginated rewards list' })
  async getRewards(
    @Req() req: ReqWithUser,
    @Query() query: QueryDto,
  ): Promise<{
    meta: { total: number; offset: number; limit: number };
    data: BalanceTransaction[];
  }> {
    const { uid } = req.user;
    const { limit, offset } = query;
    return await this.balanceTransactionService.getUserRewards(uid, limit, offset);
  }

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

  @Post('/daily-bonus-ladder/claim')
  @UseGuards(FirebaseAuthGuard)
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  @ApiOperation({ summary: 'Claim Daily Bonus Ladder reward' })
  @ApiResponse({
    status: 200,
    description: 'Daily Bonus Ladder reward claimed',
    type: ClaimDailyBonusLadderResponse,
  })
  async claimDailyBonusLadder(
    @Req() req: ReqWithUser,
    @Body() body: ClaimDailyBonusLadderDto,
  ): Promise<ClaimDailyBonusLadderResponse> {
    const { uid } = req.user;
    const { action, amount } = body;
    if (!Object.values(DailyBonusLadderAction).includes(action)) {
      throw new BadRequestException('Invalid action. Must be "claim" or "double"');
    }

    if (!amount || amount <= 0) {
      throw new BadRequestException('Amount must be greater than zero');
    }

    return await this.dataSource.manager.transaction(async (manager) => {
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

      if (hasClaimedToday) {
        throw new BadRequestException('You have already claimed the bonus today');
      }

      const baseReward = amount;
      let finalReward = baseReward;

      if (action === DailyBonusLadderAction.DoubleOrZero) {
        const random = Math.random();
        if (random <= 0.45) {
          finalReward = baseReward * 2;
        } else {
          finalReward = 0;
        }
      }

      if (finalReward > 0) {
        await this.userService.increaseBalance(uid, finalReward, manager);
      }

      await this.balanceTransactionService.createTransaction(
        {
          userUid: uid,
          amount: finalReward,
          type: BalanceChangeTypeEnum.Credit,
          reason: BalanceChangeReasonEnum.DailyBonusLadder,
          reasonCustom: `Daily Bonus Ladder: ${action}`,
        },
        manager,
      );

      return {
        rewardAmount: finalReward,
        action,
        isDoubled: action === DailyBonusLadderAction.DoubleOrZero && finalReward > 0,
      };
    });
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
