import { ApiProperty } from '@nestjs/swagger';

export class SevenDaysStreakProgressResponce {
  @ApiProperty()
  day: number;
  @ApiProperty()
  balance: number;
  @ApiProperty()
  lastCompletedAt: Date | null;
  @ApiProperty()
  earnedToday: number;
  @ApiProperty()
  serverTime: string;
}

export class ClaimSevenDaysStreakDto {
  @ApiProperty()
  claimedAmount: number;
}

export class DailyBonusLadderResponse {

}
