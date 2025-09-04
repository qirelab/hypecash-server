import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class MobileLoginDto {
  @ApiPropertyOptional({
    description: 'Referral code of the inviter',
    example: 'friend123',
  })
  @IsOptional()
  @IsString()
  referral?: string;
}