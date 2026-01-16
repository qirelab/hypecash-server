import { forwardRef, Module } from '@nestjs/common';
import { UserModule } from '@/modules/user/user.module';
import { BalanceTransactionModule } from '../balanceTransaction/balanceTransaction.module';
import { DailyBonusLadderService } from './dailyBonusLadder.service';

@Module({
  imports: [BalanceTransactionModule, forwardRef(() => UserModule)],
  providers: [DailyBonusLadderService],
  exports: [DailyBonusLadderService],
})
export class DailyBonusLadderModule { }
