import { Controller, Get, Query, UsePipes, ValidationPipe } from '@nestjs/common';
import { QueryDto } from '../review/dtos/Query.dto';
import { CashoutService } from './cashout.service';
import { CashoutWithUser } from './types/cashout.type';

@Controller('cashouts')
export class CashoutController {
  constructor(
    private readonly cashoutService: CashoutService,
  ) { }

  @Get()
  @UsePipes(new ValidationPipe({ transform: true }))
  async getCashouts(@Query() query: QueryDto): Promise<CashoutWithUser[]> {
    const { limit, offset } = query;
    return await this.cashoutService.findAll(limit, offset);
  }
}
