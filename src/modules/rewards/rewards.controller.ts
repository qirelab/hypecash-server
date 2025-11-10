import { BadRequestException, Controller, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import { FirebaseAuthGuard, ReqWithUser } from '../auth/guards/firebase-auth.guard';
import { SevenDaysStreakService } from '../sevenDaysStreak/sevenDaysStreak.service';
import { DailyBonusLadderService } from '../dailyBonusLadder/dailyBonusLadder.service';
import { ClaimSevenDaysStreakDto, DailyBonusLadderResponse, SevenDaysStreakProgressResponce } from './types/rewards.type';

@Controller('rewards')
export class RewardsController {
  constructor(
    private readonly sevenDaysStreakService: SevenDaysStreakService,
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

  @Get('/daily-bonus-ladder')
  @UseGuards(FirebaseAuthGuard)
  async getDailyBonusLadder(): Promise<DailyBonusLadderResponse> {
    const dailyBonusLadder = await this.dailyBonusLadderService.getDailyBonusLadder();
    return { dailyBonusLadder };
  }
}
