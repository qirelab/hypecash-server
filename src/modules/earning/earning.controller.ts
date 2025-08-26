import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CashoutService } from '@/modules/cashout/cashout.service';
import { BalanceTransactionService } from '@/modules/balanceTransaction/balanceTransaction.service';
import { EarningStatistics } from './types/earning.type';

@Controller('earnings')
export class EarningController {
  constructor(
    private readonly cashoutService: CashoutService,
    private readonly balanceTransactionService: BalanceTransactionService,
  ) { }

  @Get()
  @ApiOperation({ summary: 'Get overall earning statistics' })
  @ApiResponse({
    status: 200,
    description: 'Returns average time to first cashout, total earnings, cashouts yesterday, and earnings yesterday',
    type: EarningStatistics,
  })
  async getStatistics(): Promise<EarningStatistics> {
    const averageTime = await this.cashoutService.getAverageTimeToFirstCashout();
    const averageEarningYesterday = await this.balanceTransactionService.getEarningsYesterday();
    const cashoutsYesterday = await this.cashoutService.getCashoutsCountYesterday();
    const total = await this.balanceTransactionService.getTotalEarnings();
    return {
      averageTime: averageTime,
      averageEarningYesterday: averageEarningYesterday,
      cashoutsYesterday: cashoutsYesterday,
      total: total,
    };
  }
}
