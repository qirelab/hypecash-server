import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../user/entities/user.entity';
import { BalanceTransactionService } from './balanceTransaction.service';
import { BalanceTransaction } from './entities/balanceTransaction.entity';

@Module({
  imports: [TypeOrmModule.forFeature([BalanceTransaction, User], 'postgres')],
  providers: [BalanceTransactionService],
  exports: [BalanceTransactionService],
})
export class BalanceTransactionModule { }
