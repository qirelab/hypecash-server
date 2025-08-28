import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CashoutModule } from '@/modules/cashout/cashout.module';
import { Cashout } from '@/modules/cashout/entities/cashout.entity';
import { UserModule } from '@/modules/user/user.module';
import { NotificationModule } from '@/notification/notification.module';
import { BalanceTransactionModule } from '@/modules/balanceTransaction/balanceTransaction.module';
import { EarningController } from './earning.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Cashout], 'postgres'),
    forwardRef(() => UserModule),
    forwardRef(() => CashoutModule),
    NotificationModule,
    BalanceTransactionModule,
  ],
  providers: [],
  controllers: [EarningController],
  exports: [],
})
export class EarningModule { }
