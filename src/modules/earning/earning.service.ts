import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { BalanceTransactionService } from '../balanceTransaction/balanceTransaction.service';
import { BalanceChangeReasonEnum, BalanceChangeTypeEnum } from '../balanceTransaction/types/balanceTransaction.type';
import { UserService } from '../user/user.service';

@Injectable()
export class EarningService {
  private readonly logger = new Logger(EarningService.name);

  constructor(
    private readonly balanceTransactionService: BalanceTransactionService,
    private readonly userService: UserService,
  ) { }

  calculatePrize(position: number, daily: boolean): number {
    if (position === 1) {
      return daily ? 50000 : 500000;
    } else if (position === 2) {
      return daily ? 35000 : 350000;
    } else if (position === 3) {
      return daily ? 17500 : 175000;
    } else {
      const prize = (daily ? 52100 : 521000) * Math.pow(position, -0.92);
      return prize >= 100000 ? Math.round(prize / 10) * 10 : Math.round(prize);
    }
  }

  private async distributePrizes(daily: boolean): Promise<void> {
    try {
      this.logger.log(`Starting ${daily ? 'daily' : 'monthly'} prize distribution`);

      const now = new Date();
      let from: Date;
      let to: Date;

      if (daily) {
        from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0));
        to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999));
      } else {
        from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
        to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));
      }

      const result = await this.balanceTransactionService.getTotalEarningsFromTasksCompleted(
        10000,
        0,
        from,
        to,
      );

      if (!result.data || result.data.length === 0) {
        this.logger.log(`No users found for ${daily ? 'daily' : 'monthly'} prize distribution`);
        return;
      }

      for (let index = 0; index < result.data.length; index++) {
        const item = result.data[index];
        const position = index + 1;
        const prize = this.calculatePrize(position, daily);

        if (prize > 0) {
          await this.userService.increaseBalance(item.user.uid, prize);
          await this.balanceTransactionService.createTransaction({
            userUid: item.user.uid,
            amount: prize,
            type: BalanceChangeTypeEnum.Credit,
            reason: BalanceChangeReasonEnum.LeaderboardPrize,
            reasonCustom: `${daily ? 'Daily' : 'Monthly'} leaderboard prize - position ${position}`,
          });

          this.logger.log(`Awarded ${prize} to user ${item.user.uid} (position ${position})`);
        }
      }

      this.logger.log(`Completed ${daily ? 'daily' : 'monthly'} prize distribution for ${result.data.length} users`);
    } catch (error) {
      this.logger.error(`Error distributing ${daily ? 'daily' : 'monthly'} prizes: ${error}`);
    }
  }

  @Cron('59 59 23 * * *', { timeZone: 'UTC' })
  async distributeDailyPrizes(): Promise<void> {
    console.log('distributeDailyPrizes');
    await this.distributePrizes(true);
  }

  @Cron('59 59 23 28-31 * *', { timeZone: 'UTC' })
  async checkAndDistributeMonthlyPrizes(): Promise<void> {
    const now = new Date();
    const tomorrow = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
    const isLastDayOfMonth = tomorrow.getUTCDate() === 1;
    if (isLastDayOfMonth) {
      await this.distributePrizes(false);
    }
  }
}

