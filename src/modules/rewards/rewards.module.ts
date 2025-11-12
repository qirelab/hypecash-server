import { Module } from '@nestjs/common';
import { BalanceTransactionModule } from '../balanceTransaction/balanceTransaction.module';
import { SevenDaysStreakModule } from '../sevenDaysStreak/sevenDaysStreak.module';
import { DailyBonusLadderModule } from '../dailyBonusLadder/dailyBonusLadder.module';
import { UserModule } from '../user/user.module';
import { RewardsController } from './rewards.controller';

@Module({
  imports: [
    BalanceTransactionModule,
    SevenDaysStreakModule,
    DailyBonusLadderModule,
    UserModule,
  ],
  providers: [],
  controllers: [RewardsController],
  exports: [],
})
export class RewardsModule { }
