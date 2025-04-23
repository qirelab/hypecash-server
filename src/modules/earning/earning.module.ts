import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CashoutService } from '@/modules/cashout/cashout.service';
import { CashoutModule } from '@/modules/cashout/cashout.module';
import { Cashout } from '@/modules/cashout/entities/cashout.entity';
import { UserModule } from '@/modules/user/user.module';
import { NotificationModule } from '@/notification/notification.module';
import { UserTask } from '../userTask/entities/usertask.entity';
import { Earning } from './entities/earnings.entity';
import { EarningService } from './earning.service';
import { EarningController } from './earning.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Earning, Cashout, UserTask]),
    forwardRef(() => UserModule),
    forwardRef(() => CashoutModule),
    NotificationModule,
  ],
  providers: [EarningService, CashoutService],
  controllers: [EarningController],
  exports: [EarningService],
})
export class EarningModule { }
