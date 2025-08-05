import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional } from 'class-validator';

export class SendVerificationDto {
  @ApiProperty()
  @IsOptional()
  @IsString()
  token?: string;
}
