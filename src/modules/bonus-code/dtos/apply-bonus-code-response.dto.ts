import { ApiProperty } from '@nestjs/swagger';

export class ApplyBonusCodeResponseDto {
  @ApiProperty()
  success: boolean;

  @ApiProperty()
  bonusAmount: number;
}


