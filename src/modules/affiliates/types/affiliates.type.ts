export interface UserAffiliatesStatsDto {
  earnings: {
    total: number;
    commission: number;
    last30days: number;
  };
  countUserReffer: number;
}

export interface UserReferredDto {
  referrerUserUid: string;
  referredUserUid: string;
  user: {
    email: string;
    avatarUrl: string;
    totalEarned: number;
    countCompletedOffers: number;
  }
}

export interface ClaimReferralDto {
  claimedAmount: number;
}

export interface LeaderboardUserDto {
  name: string;
  avatarUrl: string;
  totalEarned: number;
  position: number;
}