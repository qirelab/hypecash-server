import { Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { FirebaseAuthGuard, ReqWithUser } from '../auth/guards/firebase-auth.guard';
import { SevenDaysStreakService } from '../sevenDaysStreak/sevenDaysStreak.service';
import { ClaimSevenDaysStreakDto, SevenDaysStreakProgressResponce } from './types/rewards.type';

@Controller('rewards')
export class RewardsController {
  constructor(
    private readonly sevenDaysStreakService: SevenDaysStreakService,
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
}
