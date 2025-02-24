import { Controller, Get } from '@nestjs/common';
import { CashoutService } from '@/modules/cashout/cashout.service';
import { EarningService } from './earning.service';
import { EarningStatistics } from './types/earning.type';

@Controller('earnings')
export class EarningController {
  constructor(
    private readonly earningService: EarningService,
    private readonly cashoutService: CashoutService,
  ) { }

  @Get()
  async getStatistics(): Promise<EarningStatistics> {
    const averageTime = await this.cashoutService.getAverageTimeToFirstCashout();
    const averageEarningYesterday = await this.earningService.getEarningsYesterday();
    const cashoutsYesterday = await this.cashoutService.getCashoutsCountYesterday();
    const total = await this.earningService.getTotalEarnings();
    return {
      averageTime: averageTime,
      averageEarningYesterday: averageEarningYesterday,
      cashoutsYesterday: cashoutsYesterday,
      total: total,
    };
  }
}
