import { ApiProperty } from '@nestjs/swagger';
import { DailyBonusLadderDto } from '../../dailyBonusLadder/dtos/DailyBonusLadder.dto';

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

export class DailyBonusLadderAvailabilityResponse {
  @ApiProperty()
  isAvailable: boolean;
  @ApiProperty()
  hasCashedOutToday: boolean;
}

export class DailyBonusLadderResponse {
  @ApiProperty()
  dailyBonusLadder: DailyBonusLadderDto;
  @ApiProperty()
  isAvailable: boolean;
  @ApiProperty()
  hasCashedOutToday: boolean;
}