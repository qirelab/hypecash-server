import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReferralEarningModule } from '../referralEarning/referralEarning.module';
import { BalanceTransactionModule } from '../balanceTransaction/balanceTransaction.module';
import { ReferralModule } from '../referral/referral.module';
import { UserModule } from '../user/user.module';
import { UserOfferModule } from '../userOffer/userOffer.module';
import { ReferralEarning } from '../referralEarning/entities/referralEarning.entity';
import { ReferralCommissionWithdrawal } from '../referralEarning/entities/referralCommissionWithdrawal.entity';
import { ReferralEarningLink } from '../referralEarning/entities/referralEarningLink.entity';
import { AffiliatesService } from './affiliates.service';
import { AffiliatesController } from './affiliates.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([ReferralEarning, ReferralCommissionWithdrawal, ReferralEarningLink], 'postgres'),
    ReferralEarningModule, BalanceTransactionModule, ReferralModule, CacheModule.register(),
    UserModule, UserOfferModule,
  ],
  providers: [AffiliatesService],
  controllers: [AffiliatesController],
  exports: [AffiliatesService],
})
export class AffiliatesModule { }
