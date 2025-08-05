import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CashoutModule } from '@/modules/cashout/cashout.module';
import { Cashout } from '@/modules/cashout/entities/cashout.entity';
import { UserModule } from '@/modules/user/user.module';
import { NotificationModule } from '@/notification/notification.module';
import { Earning } from './entities/earnings.entity';
import { EarningService } from './earning.service';
import { EarningController } from './earning.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Earning, Cashout], 'mongo'),
    forwardRef(() => UserModule),
    forwardRef(() => CashoutModule),
    NotificationModule,
  ],
  providers: [EarningService],
  controllers: [EarningController],
  exports: [EarningService],
})
export class EarningModule { }
