import { ApiProperty } from '@nestjs/swagger';

class EarningsDto {
  @ApiProperty()
  earning: number;

  @ApiProperty()
  last30days: number;

  @ApiProperty()
  referral: number;
}

export class UserStatistic {
  @ApiProperty({ type: EarningsDto })
  earnings: EarningsDto;

  @ApiProperty()
  countUserReffer: number;

  @ApiProperty()
  countCompletedOffers: number;
}

export interface User {
    uid: string;
    name: string;
    avatarUrl?: string;
    email: string;
    createdAt: Date;
    prevLoginAt: Date;
    private: boolean;
    signUpCountryCode: string;
    referralLink: string;
    emailVerified: boolean;
    promoEmailsOn: boolean;
}
