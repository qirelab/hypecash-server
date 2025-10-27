import { Module } from '@nestjs/common';
import { BalanceTransactionModule } from '../balanceTransaction/balanceTransaction.module';
import { SevenDaysStreakModule } from '../sevenDaysStreak/sevenDaysStreak.module';
import { RewardsController } from './rewards.controller';

@Module({
  imports: [
    BalanceTransactionModule,
    SevenDaysStreakModule,
  ],
  providers: [],
  controllers: [RewardsController],
  exports: [],
})
export class RewardsModule { }
