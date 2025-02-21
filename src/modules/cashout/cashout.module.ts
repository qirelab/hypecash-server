import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '@/modules/user/entities/user.entity';
import { UserModule } from '@/modules/user/user.module';
import { UserService } from '@/modules/user/user.service';
import { Cashout } from './entities/cashout.entity';
import { CashoutService } from './cashout.service';

@Module({
  imports: [TypeOrmModule.forFeature([Cashout, User]), UserModule],
  providers: [CashoutService, UserService],
  exports: [CashoutService],
})
export class CashoutModule { }
