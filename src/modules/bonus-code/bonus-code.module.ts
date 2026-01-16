import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../user/entities/user.entity';
import { UserModule } from '../user/user.module';
import { BalanceTransactionModule } from '../balanceTransaction/balanceTransaction.module';
import { BonusCode } from './entities/bonus-code.entity';
import { BonusCodeUsage } from './entities/bonus-code-usage.entity';
import { BonusCodeService } from './bonus-code.service';
import { BonusCodeController } from './bonus-code.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([BonusCode, BonusCodeUsage, User], 'postgres'),
    UserModule,
    BalanceTransactionModule,
  ],
  providers: [BonusCodeService],
  controllers: [BonusCodeController],
  exports: [BonusCodeService],
})
export class BonusCodeModule { }


