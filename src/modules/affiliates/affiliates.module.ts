import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { ReferralEarningModule } from '../referralEarning/referralEarning.module';
import { BalanceTransactionModule } from '../balanceTransaction/balanceTransaction.module';
import { ReferralModule } from '../referral/referral.module';
import { UserModule } from '../user/user.module';
import { UserOfferModule } from '../userOffer/userOffer.module';
import { AffiliatesController } from './affiliates.controller';
import { AffiliatesService } from './affiliates.service';

@Module({
  imports: [
    ReferralEarningModule, BalanceTransactionModule, ReferralModule, CacheModule.register(),
    UserModule, UserOfferModule,
  ],
  providers: [AffiliatesService],
  controllers: [AffiliatesController],
  exports: [AffiliatesService],
})
export class AffiliatesModule { }
