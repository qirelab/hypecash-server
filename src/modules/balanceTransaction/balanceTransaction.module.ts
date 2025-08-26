import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BalanceTransactionService } from './balanceTransaction.service';
import { BalanceTransaction } from './entities/balanceTransaction.entity';

@Module({
  imports: [TypeOrmModule.forFeature([BalanceTransaction], 'postgres')],
  providers: [BalanceTransactionService],
  exports: [BalanceTransactionService],
})
export class BalanceTransactionModule { }
