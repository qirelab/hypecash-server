import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationModule } from '@/notification/notification.module';
import { BalanceTransactionModule } from '../balanceTransaction/balanceTransaction.module';
import { UserModule } from '../user/user.module';
import { SevenDaysStreakService } from './sevenDaysStreak.service';
import { SevenDaysStreak } from './entities/sevenDaysStreak.entity';

@Module({
  imports: [TypeOrmModule.forFeature([SevenDaysStreak], 'postgres'),
    BalanceTransactionModule,
    forwardRef(() => UserModule),
    NotificationModule,
  ],
  providers: [SevenDaysStreakService],
  exports: [SevenDaysStreakService],
})
export class SevenDaysStreakModule { }
