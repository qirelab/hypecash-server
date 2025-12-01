import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { getNextEligibleTier, getTierInfo } from '@/utils/utils';
import { ReferralEarningService } from '../referralEarning/referralEarning.service';
import { BalanceTransactionService } from '../balanceTransaction/balanceTransaction.service';
import { UserService } from '../user/user.service';
import { UserOfferService } from '../userOffer/userOffer.service';
import { ReferralService } from '../referral/referral.service';
import { BalanceChangeReasonEnum, BalanceChangeTypeEnum } from '../balanceTransaction/types/balanceTransaction.type';
import { LeaderboardUserDto, UserReferredDto } from './types/affiliates.type';

@Injectable()
export class AffiliatesService {
  constructor(
    private readonly referralEarningService: ReferralEarningService,
    private readonly balanceTransactionService: BalanceTransactionService,
    private readonly userService: UserService,
    private readonly userOfferService: UserOfferService,
    private readonly referralService: ReferralService,
    @InjectDataSource('postgres')
    private dataSource: DataSource,
  ) { }

  async getCommisionReferrerUserUid(referrerUserUid: string): Promise<number> {
    const lastDateClaim = await this.balanceTransactionService.findLastAffiliateClaimDate(referrerUserUid);
    const totalUnclaimed = await this.referralEarningService.calculateReferralEarnings(
      referrerUserUid,
      lastDateClaim || undefined,
    );
    return totalUnclaimed < 0 ? 0 : totalUnclaimed;
  }

  async getCommisionReferrerUserUidLast30Days(referrerUserUid: string): Promise<number> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    thirtyDaysAgo.setHours(0, 0, 0, 0);

    const lastDateClaim = await this.balanceTransactionService.findLastAffiliateClaimDate(referrerUserUid);
    const startDate = lastDateClaim && lastDateClaim > thirtyDaysAgo ? lastDateClaim : thirtyDaysAgo;

    const totalUnclaimed = await this.referralEarningService.calculateReferralEarnings(
      referrerUserUid,
      startDate,
    );
    return totalUnclaimed < 0 ? 0 : totalUnclaimed;
  }

  async checkTier(
    uid: string,
    currentTier: number,
    totalEarned: number,
    totalEarnedLast30Days: number,
  ): Promise<number> {
    if (totalEarned <= 0 || currentTier == null) return currentTier;

    const nextTier = getNextEligibleTier(currentTier, totalEarned, totalEarnedLast30Days);
    if (!nextTier || nextTier === currentTier) return currentTier;

    await this.userService.updateUserTier(uid, nextTier);
    return nextTier;
  }

  async handleClaimMoney(userUid: string, tier: number, amount: number): Promise<number> {
    const { percent } = getTierInfo(tier);
    const claimedAmount = amount * percent;
    if (claimedAmount <= 0) {
      throw new BadRequestException('Claimed amount must be greater than zero.');
    }
    return await this.dataSource.manager.transaction(async (manager) => {
      const balanceChanged = await this.userService.increaseBalance(userUid, claimedAmount, manager);
      if (balanceChanged) {
        await this.balanceTransactionService.createTransaction({
          userUid,
          amount: claimedAmount,
          type: BalanceChangeTypeEnum.Credit,
          reason: BalanceChangeReasonEnum.AffiliatesClaim,
        }, manager);
        return claimedAmount;
      }
      return 0;
    });
  }

  async getTopAffiliates(): Promise<LeaderboardUserDto[]> {
    const allUsersClaimedMoney = await this.balanceTransactionService.getTotalAffiliateClaimsByUserWithLimit();
    const leaderboardData: LeaderboardUserDto[] = await Promise.all(
      allUsersClaimedMoney.map(async ({ userUid, totalAmount, position }) => {
        const user = await this.userService.findOne(userUid);

        return {
          uid: userUid,
          name: user?.name || 'Unknown',
          avatarUrl: user?.avatarUrl || '',
          totalEarned: totalAmount,
          position,
        };
      }),
    );
    return leaderboardData;
  }

  async getReferralsWithOffers(
    uid: string,
    limit?: number,
    offset?: number,
  ): Promise<{
    meta: { total: number; offset: number; limit: number };
    data: UserReferredDto[];
  }> {
    const referredUsersEarnedMoney = await this.referralEarningService.getReferralEarningsByReferrer(uid);
    const allReferredUsers = await this.referralService.findAllByReferrerUserUid(uid);

    const total = allReferredUsers?.length || 0;
    const parsedOffset = offset || 0;
    const parsedLimit = limit && limit > 0 ? limit : total;
    const paginatedReferredUsers = allReferredUsers?.slice(parsedOffset, parsedOffset + parsedLimit) || [];
    const referredUsersWithInfo: UserReferredDto[] = await Promise.all(
      paginatedReferredUsers.map(async ({ referredUserUid, createdAt }) => {
        const user = await this.userService.findOne(referredUserUid);
        const earnings = referredUsersEarnedMoney.find(e => e.referredUserUid === referredUserUid);
        const countCompletedOffers = await this.userOfferService.getCompletedUserOfferCountByUserUid(referredUserUid);

        return {
          referrerUserUid: uid,
          referredUserUid,
          user: {
            email: user?.email || 'Unknown',
            name: user?.name || 'Unknown',
            avatarUrl: user?.avatarUrl || '',
            totalEarned: earnings?.totalEarnings || 0,
            countCompletedOffers: countCompletedOffers,
            joinedAt: createdAt,
          },
        };
      }),
    );

    return {
      meta: {
        total,
        offset: parsedOffset,
        limit: parsedLimit,
      },
      data: referredUsersWithInfo,
    };
  }
}
