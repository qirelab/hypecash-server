import { IsNumber, Min, IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class GiftCardPurchaseDto {
  @ApiProperty({ example: 'Amazon' })
  @IsString()
  @IsNotEmpty()
  brandName: string;

  @ApiProperty({ example: 50 })
  @IsNumber()
  @Min(1)
  amount: number;

  @ApiProperty({ example: 50 })
  @IsNumber()
  @Min(1)
  amountInCurrency: number;

  @ApiProperty({ example: 1 })
  @IsNumber()
  @IsNotEmpty()
  exchangeRate: number;

  @ApiProperty({ example: 'USD' })
  @IsString()
  @IsNotEmpty()
  currencyCode: string;
}
