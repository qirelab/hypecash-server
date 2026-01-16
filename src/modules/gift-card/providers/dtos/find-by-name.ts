import { IsNumber, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class FindBrandByNameParams {
    @ApiProperty()
    @IsNumber()
    @IsOptional()
    pageSize?: number;

    @ApiProperty()
    @IsNumber()
    @IsOptional()
    pageNumber?: number;

    @ApiProperty()
    @IsString()
    @IsOptional()
    productName?: string;

    @ApiProperty()
    @IsString()
    @IsOptional()
    countryCode?: string;
}