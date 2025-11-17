import { Controller, Get, UsePipes, ValidationPipe, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { RealIP } from 'nestjs-real-ip';
import * as geoip from 'geoip-lite';
import { CashoutService } from '../cashout/cashout.service';
import { ReloadlyService } from './providers/reloadly.service';
import { AvailabilityResponseDto } from './dtos/availability-response.dto';

@Controller('gift-card')
@ApiTags('Gift Card')
export class GiftCardController {
  private readonly logger = new Logger(GiftCardController.name);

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
  @ApiResponse({
    status: 500,
    description: 'Error occurred while checking availability',
  })
  async getAvailability(
    @RealIP() ip: string,
  ): Promise<AvailabilityResponseDto> {
    const countryCode = geoip.lookup(ip)?.country || 'DE';
    let currencyCode: string;
    let usdExchangeRate: number;
    let availability;

    try {
      currencyCode = await this.reloadlyService.getCountryInfo(countryCode);
    } catch (error) {
      const errorDetails = this.extractErrorDetails(error);
      this.logger.error(`Error in getCountryInfo: ${JSON.stringify(errorDetails)}`);
      throw new HttpException(
        {
          message: errorDetails.message,
          error: 'Failed to get country info',
          method: 'getCountryInfo',
          details: errorDetails,
        },
        errorDetails.statusCode || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    try {
      usdExchangeRate = await this.reloadlyService.getExchangeRate(currencyCode);
    } catch (error) {
      const errorDetails = this.extractErrorDetails(error);
      this.logger.error(`Error in getExchangeRate: ${JSON.stringify(errorDetails)}`);
      throw new HttpException(
        {
          message: errorDetails.message,
          error: 'Failed to get exchange rate',
          method: 'getExchangeRate',
          details: errorDetails,
        },
        errorDetails.statusCode || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    try {
      availability = await this.reloadlyService.getAvailability(countryCode);
    } catch (error) {
      const errorDetails = this.extractErrorDetails(error);
      this.logger.error(`Error in getAvailability: ${JSON.stringify(errorDetails)}`);
      throw new HttpException(
        {
          message: errorDetails.message,
          error: 'Failed to get gift card availability',
          method: 'getAvailability',
          details: errorDetails,
        },
        errorDetails.statusCode || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return {
      country: countryCode,
      availability,
      currencyCode,
      usdExchangeRate,
    };
  }

  private extractErrorDetails(error): {
    message: string;
    statusCode?: number;
    response?;
    url?: string;
  } {
    if (error?.isAxiosError) {
      return {
        message: error.response?.data?.message || error.message || 'Request failed',
        statusCode: error.response?.status || error.status || 500,
        response: error.response?.data,
        url: error.config?.url || error.request?.url,
      };
    }
    if (error?.status || error?.statusCode) {
      return {
        message: error.message || 'HTTP error occurred',
        statusCode: error.status || error.statusCode,
        response: error.response,
      };
    }
    if (error instanceof Error) {
      return {
        message: error.message,
        statusCode: 500,
      };
    }
    return {
      message: String(error),
      statusCode: 500,
    };
  }
}