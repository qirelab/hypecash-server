import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CashoutModule } from '@/modules/cashout/cashout.module';
import { Cashout } from '@/modules/cashout/entities/cashout.entity';
import { UserModule } from '@/modules/user/user.module';
import { NotificationModule } from '@/notification/notification.module';
import { BalanceTransactionModule } from '@/modules/balanceTransaction/balanceTransaction.module';
import { UserOfferModule } from '../userOffer/userOffer.module';
import { ReferralModule } from '../referral/referral.module';
import { EarningController } from './earning.controller';
import { EarningService } from './earning.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Cashout], 'postgres'),
    forwardRef(() => UserModule),
    forwardRef(() => CashoutModule),
    NotificationModule,
    BalanceTransactionModule,
    UserOfferModule,
    ReferralModule,
  ],
  providers: [EarningService],
  controllers: [EarningController],
  exports: [EarningService],
})
export class EarningModule {}
