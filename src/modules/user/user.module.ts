import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RequestsLogsService } from '@/modules/requestsLogs/requestsLogs.service';
import { RequestsLogs } from '@/modules/requestsLogs/entities/requestsLogs.entity';
import { EmailService } from '@/modules/email/email.service';
import { AuthService } from '@/modules/auth/auth.service';
import { NotificationModule } from '@/notification/notification.module';
import { OfferModule } from '../offer/offer.module';
import { UserOfferModule } from '../userOffer/userOffer.module';
import { CashoutModule } from '../cashout/cashout.module';
import { BalanceTransactionModule } from '../balanceTransaction/balanceTransaction.module';
import { ReferralModule } from '../referral/referral.module';
import { BalanceTransaction } from '../balanceTransaction/entities/balanceTransaction.entity';
import { User } from './entities/user.entity';
import { UserService } from './user.service';
import { UserController } from './user.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, RequestsLogs, BalanceTransaction], 'postgres'),
    OfferModule, UserOfferModule,
    forwardRef(() => CashoutModule), UserOfferModule, NotificationModule, BalanceTransactionModule, ReferralModule,
  ],
  controllers: [UserController],
  providers: [UserService, EmailService, AuthService, RequestsLogsService],
  exports: [UserService],
})
export class UserModule { }
