import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '@/modules/user/entities/user.entity';
import { UserModule } from '@/modules/user/user.module';
import { UserService } from '@/modules/user/user.service';
import { Cashout } from './entities/cashout.entity';
import { CashoutService } from './cashout.service';
import { CashoutController } from './cashout.controller';
import { NotificationModule } from '@/notification/notification.module';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [TypeOrmModule.forFeature([Cashout, User]), UserModule, NotificationModule],
  providers: [CashoutService, UserService],
  controllers: [CashoutController],
  exports: [CashoutService],
})
export class CashoutModule { }
