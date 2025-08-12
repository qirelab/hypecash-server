import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserModule } from '@/modules/user/user.module';
import { NotificationModule } from '@/notification/notification.module';
import { BalanceTransactionModule } from '../balanceTransaction/balanceTransaction.module';
import { Cashout } from './entities/cashout.entity';
import { CashoutService } from './cashout.service';
import { CashoutController } from './cashout.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Cashout], 'postgres'),
    forwardRef(() => UserModule),
    NotificationModule,
    BalanceTransactionModule],
  providers: [CashoutService],
  controllers: [CashoutController],
  exports: [CashoutService],
})
export class CashoutModule { }
