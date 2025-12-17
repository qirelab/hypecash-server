import { ApiProperty } from '@nestjs/swagger';

export class UserAffiliatesStatsEarningsDto {
  @ApiProperty()
  total: number;
  @ApiProperty()
  commission: number;
  @ApiProperty()
  last30days: number;
}

export class UserAffiliatesStatsDto {
  @ApiProperty()
  earnings: UserAffiliatesStatsEarningsDto;
  @ApiProperty()
  countUserReffer: number;
}

export class UserReferredInfoDto {
  @ApiProperty()
  email: string;
  @ApiProperty()
  name: string;
  @ApiProperty()
  avatarUrl: string;
  @ApiProperty()
  totalEarned: number;
  @ApiProperty()
  commissionPaid: number;
  @ApiProperty()
  commissionPending: number;
  @ApiProperty()
  totalCommission: number;
  @ApiProperty()
  countCompletedOffers: number;
  @ApiProperty()
  joinedAt: Date;
}

export class UserReferredDto {
  @ApiProperty()
  referrerUserUid: string;
  @ApiProperty()
  referredUserUid: string;
  @ApiProperty()
  user: UserReferredInfoDto;
}

export class ClaimReferralDto {
  @ApiProperty()
  claimedAmount: number;
}

export class LeaderboardUserDto {
  @ApiProperty()
  uid: string;
  @ApiProperty()
  name: string;
  @ApiProperty()
  avatarUrl: string;
  @ApiProperty()
  totalEarned: number;
  @ApiProperty()
  position: number;
}

export class ChartEarningDto {
  @ApiProperty()
  amount: number;
  @ApiProperty()
  createAt: Date;
}

export class ChartQueryDto {
  @ApiProperty()
  lastdays?: number;
}

export class LeaderboardUserProfileStatisticDto {
  @ApiProperty()
  totalEarned: number;
  @ApiProperty()
  countCompletedOffers: number;
}

export class LeaderboardUserProfileDto {
  @ApiProperty()
  avatarUrl: string;
  @ApiProperty()
  name: string;
  @ApiProperty()
  statistic: LeaderboardUserProfileStatisticDto | null;
}

export class ReferrerUserPublicDto {
  @ApiProperty()
  email: string;
  @ApiProperty()
  avatarUrl: string;
}

export class LeaderboardEntryResponseDto {
  @ApiProperty()
  isPrivate: boolean;
  @ApiProperty()
  leaderboardUser: LeaderboardUserProfileDto;
  @ApiProperty()
  referrerUser: ReferrerUserPublicDto | null;
}