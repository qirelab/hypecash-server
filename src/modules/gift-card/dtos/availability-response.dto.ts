import { ApiProperty } from '@nestjs/swagger';
import { AvailabilityMetodDto } from './availability-metod.dto';

export class AvailabilityResponseDto {
    @ApiProperty({ example: 'US', description: 'Country code' })
    country: string;

    @ApiProperty({ type: AvailabilityMetodDto })
    availability: AvailabilityMetodDto;
}

