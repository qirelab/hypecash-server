import { IsString, IsNotEmpty, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AvailabilityQueryDto {
    @ApiProperty({ example: 'US' })
    @IsString()
    @IsNotEmpty()
    @Length(2, 2)
    country: string;
}

