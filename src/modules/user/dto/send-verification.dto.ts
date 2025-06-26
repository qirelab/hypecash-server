import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SendVerificationDto {
  @ApiProperty()
  @IsString()
  token: string;
}
