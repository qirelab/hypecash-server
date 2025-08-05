import { forwardRef, Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TaskModule } from '@/modules/task/task.module';
import { UserModule } from '@/modules/user/user.module';
import { NotificationModule } from '@/notification/notification.module';
import { UserOfferModule } from '../userOffer/userOffer.module';
import { BalanceTransactionModule } from '../balanceTransaction/balanceTransaction.module';
import { ReferralEarningModule } from '../referralEarning/referralEarning.module';
import { OfferService } from './offer.service';
import { OfferController } from './offer.controller';
import { Offer } from './entities/offer.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Offer], 'mongo'),
    forwardRef(() => UserModule), ScheduleModule.forRoot(),
    TaskModule, UserOfferModule, NotificationModule, BalanceTransactionModule, ReferralEarningModule],
  controllers: [OfferController],
  providers: [OfferService],
  exports: [OfferService],
})
export class OfferModule { }
