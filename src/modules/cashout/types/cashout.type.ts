import { ApiProperty } from '@nestjs/swagger';

export class CashoutWithUser {
  @ApiProperty()
  id: string;
  @ApiProperty()
  amount: number;
  @ApiProperty()
  method: string;
  @ApiProperty()
  completedAt: Date;
  @ApiProperty()
  name: string;
  @ApiProperty()
  avatarUrl: string;
}
