import { Controller, Get, UsePipes, ValidationPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { RealIP } from 'nestjs-real-ip';
import * as geoip from 'geoip-lite';
import { CashoutService } from '../cashout/cashout.service';
import { ReloadlyService } from './providers/reloadly.service';
import { AvailabilityResponseDto } from './dtos/availability-response.dto';

@Controller('gift-card')
@ApiTags('Gift Card')
export class GiftCardController {
  constructor(private readonly reloadlyService: ReloadlyService,
    private readonly cashoutService: CashoutService) { }

  @Get('availability')
  @UsePipes(new ValidationPipe({ transform: true }))
  @ApiOperation({ summary: 'Check availability of gift cards by country' })
  @ApiResponse({
    status: 200,
    description: 'Returns availability status for default gift card brands',
    type: AvailabilityResponseDto,
  })
  async getAvailability(
    @RealIP() ip: string,
  ): Promise<AvailabilityResponseDto> {
    const countryCode = geoip.lookup(ip)?.country || 'DE';
    const currencyCode = await this.reloadlyService.getCountryInfo(countryCode);
    const usdExchangeRate = await this.reloadlyService.getExchangeRate(currencyCode);
    return {
      country: countryCode,
      availability: await this.reloadlyService.getAvailability(countryCode),
      currencyCode, usdExchangeRate,
    };
  }
}