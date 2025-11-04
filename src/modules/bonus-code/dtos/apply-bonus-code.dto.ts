import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class ApplyBonusCodeDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  code: string;
}


