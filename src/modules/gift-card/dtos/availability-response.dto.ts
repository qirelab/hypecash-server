import { ApiProperty } from '@nestjs/swagger';
import { AvailabilityMetodDto } from './availability-metod.dto';

export class AvailabilityResponseDto {
    @ApiProperty({ example: 'US', description: 'Country code' })
    country: string;

    @ApiProperty({ type: AvailabilityMetodDto })
    availability: AvailabilityMetodDto;

    @ApiProperty({ example: 'USD', description: 'Currency code' })
    currencyCode: string;

    @ApiProperty({ example: 1.0, description: 'Exchange rate from USD to currency' })
    usdExchangeRate: number;
}

