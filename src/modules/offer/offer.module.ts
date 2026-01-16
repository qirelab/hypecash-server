import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CacheModule } from '@nestjs/cache-manager';
import { TaskModule } from '@/modules/task/task.module';
import { UserModule } from '@/modules/user/user.module';
import { NotificationModule } from '@/notification/notification.module';
import { UserOfferModule } from '../userOffer/userOffer.module';
import { BalanceTransactionModule } from '../balanceTransaction/balanceTransaction.module';
import { ReferralEarningModule } from '../referralEarning/referralEarning.module';
import { UserTaskModule } from '../userTask/userTask.module';
import { OfferCallbackTransactionModule } from '../offerCallbackTransaction/offerCallbackTransaction.module';
import { SevenDaysStreakModule } from '../sevenDaysStreak/sevenDaysStreak.module';
import { OfferService } from './offer.service';
import { OfferController } from './offer.controller';
import { Offer } from './entities/offer.entity';
import { NotikIdsGuard } from './guards/notik-ids.guard';
import { CacheByLocationInterceptor } from './interceptors/cache-by-location.interceptor';

@Module({
  imports: [
    TypeOrmModule.forFeature([Offer], 'postgres'),
    CacheModule.register(),
    forwardRef(() => UserModule),
    TaskModule, UserOfferModule, NotificationModule, UserTaskModule, SevenDaysStreakModule,
    BalanceTransactionModule, ReferralEarningModule, OfferCallbackTransactionModule],
  controllers: [OfferController],
  providers: [OfferService, NotikIdsGuard, CacheByLocationInterceptor],
  exports: [OfferService],
})
export class OfferModule { }
