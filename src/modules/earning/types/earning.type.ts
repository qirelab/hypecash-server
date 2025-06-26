import { ApiProperty } from '@nestjs/swagger';

export class EarningStatistics {
  @ApiProperty()
  averageTime: number;
  @ApiProperty()
  averageEarningYesterday: number;
  @ApiProperty()
  cashoutsYesterday: number;
  @ApiProperty()
  total: number;
}