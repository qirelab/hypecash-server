import { Injectable } from '@nestjs/common';
import { BalanceTransactionService } from '../balanceTransaction/balanceTransaction.service';
import { DailyBonusLadderDto } from './dtos/DailyBonusLadder.dto';


@Injectable()
export class DailyBonusLadderService {
  constructor(private readonly balanceTransactionService: BalanceTransactionService) { }

  async getDailyBonusLadder(): Promise<DailyBonusLadderDto> {
    const topWins = await this.balanceTransactionService.getTopThreeWins();
    // TODO: implement getLevels
    return {
      topWins,
    };
  }
}
