import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsPositive } from 'class-validator';
import { DailyBonusLadderDto } from '../../dailyBonusLadder/dtos/DailyBonusLadder.dto';

export enum DailyBonusLadderAction {
  Claim = 'claim',
  DoubleOrZero = 'double',
}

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

export class ClaimDailyBonusLadderDto {
  @ApiProperty({ enum: DailyBonusLadderAction })
  @IsEnum(DailyBonusLadderAction)
  action: DailyBonusLadderAction;

  @ApiProperty()
  @IsNumber()
  @IsPositive()
  amount: number;
}

export class ClaimDailyBonusLadderResponse {
  @ApiProperty()
  rewardAmount: number;
  @ApiProperty({ enum: DailyBonusLadderAction })
  action: DailyBonusLadderAction;
  @ApiProperty()
  isDoubled: boolean;
}