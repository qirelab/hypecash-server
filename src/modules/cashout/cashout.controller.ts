import { Controller, Get, Param, Query, Req, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { CashoutService } from './cashout.service';
import { Cashout } from './entities/cashout.entity';
import { QueryDto } from '../review/dtos/Query.dto';

@Controller('cashouts')
export class CashoutController {
  constructor(
    private readonly cashoutService: CashoutService,
  ) { }

  @Get()
  @UsePipes(new ValidationPipe({ transform: true }))
  async getCashouts(@Query() query: QueryDto): Promise<{ total: number; data: Cashout[] }> {
    const { limit, offset } = query;
    return await this.cashoutService.findAll(limit, offset);
  }
}
