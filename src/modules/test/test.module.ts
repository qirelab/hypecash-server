import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { UserModule } from '../user/user.module';
import { RequestsLogsModule } from '../requestsLogs/requestsLogs.module';
import { ReferralModule } from '../referral/referral.module';
import { ReviewModule } from '../review/review.module';
import { BalanceTransactionModule } from '../balanceTransaction/balanceTransaction.module';
import { CashoutModule } from '../cashout/cashout.module';
import { TestController } from './test.controller';

@Module({
  imports: [AuthModule, UserModule, RequestsLogsModule, ReferralModule, ReviewModule, BalanceTransactionModule, CashoutModule],
  providers: [],
  controllers: [TestController],
})
export class TestModule { }
