import { ApiProperty } from '@nestjs/swagger';

export class AvailabilityMetodDto {
    @ApiProperty({ example: true, description: 'Availability status for Visa gift cards' })
    Visa: boolean;

    @ApiProperty({ example: true, description: 'Availability status for Google Play gift cards' })
    'Google Play': boolean;

    @ApiProperty({ example: false, description: 'Availability status for Apple gift cards' })
    Apple: boolean;

    @ApiProperty({ example: true, description: 'Availability status for Amazon gift cards' })
    Amazon: boolean;
}