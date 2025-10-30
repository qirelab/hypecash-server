import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { UserModule } from '../user/user.module';
import { RequestsLogsModule } from '../requestsLogs/requestsLogs.module';
import { ReferralModule } from '../referral/referral.module';
import { ReviewModule } from '../review/review.module';
import { BalanceTransactionModule } from '../balanceTransaction/balanceTransaction.module';
import { OfferModule } from '../offer/offer.module';
import { CashoutModule } from '../cashout/cashout.module';
import { UserOfferModule } from '../userOffer/userOffer.module';
import { ReferralEarningModule } from '../referralEarning/referralEarning.module';
import { GiftCardModule } from '../gift-card/gift-card.module';
import { TestController } from './test.controller';

@Module({
  imports: [
    AuthModule, UserModule, RequestsLogsModule,
    ReferralModule, ReviewModule, BalanceTransactionModule,
    OfferModule, CashoutModule, UserOfferModule, ReferralEarningModule,
    GiftCardModule,
  ],
  providers: [],
  controllers: [TestController],
})
export class TestModule { }
