import { ApiProperty } from '@nestjs/swagger';

export class SendVerificationDto {
  @ApiProperty()
  token: string;
}
