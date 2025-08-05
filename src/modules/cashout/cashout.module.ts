import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '@/modules/user/entities/user.entity';
import { UserModule } from '@/modules/user/user.module';
import { UserService } from '@/modules/user/user.service';
import { NotificationModule } from '@/notification/notification.module';
import { BalanceTransactionModule } from '../balanceTransaction/balanceTransaction.module';
import { Cashout } from './entities/cashout.entity';
import { CashoutService } from './cashout.service';
import { CashoutController } from './cashout.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([User], 'postgres'),
    TypeOrmModule.forFeature([Cashout], 'mongo'),
    forwardRef(() => UserModule),
    NotificationModule,
    BalanceTransactionModule],
  providers: [CashoutService, UserService],
  controllers: [CashoutController],
  exports: [CashoutService],
})
export class CashoutModule { }
