import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserModule } from '@/modules/user/user.module';
import { NotificationModule } from '@/notification/notification.module';
import { BalanceTransactionModule } from '../balanceTransaction/balanceTransaction.module';
import { GiftCardModule } from '../gift-card/gift-card.module';
import { EmailService } from '../email/email.service';
import { User } from '../user/entities/user.entity';
import { Cashout } from './entities/cashout.entity';
import { CashoutService } from './cashout.service';
import { CashoutController } from './cashout.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Cashout], 'postgres'),
    forwardRef(() => UserModule),
    NotificationModule,
    BalanceTransactionModule,
    forwardRef(() => GiftCardModule),
  ],
  providers: [CashoutService, EmailService],
  controllers: [CashoutController],
  exports: [CashoutService],
})
export class CashoutModule { }
