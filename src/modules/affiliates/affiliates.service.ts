import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { getNextEligibleTier, getTierInfo } from '@/utils/utils';
import { ReferralEarningService } from '../referralEarning/referralEarning.service';
import { BalanceTransactionService } from '../balanceTransaction/balanceTransaction.service';
import { UserService } from '../user/user.service';
import { UserOfferService } from '../userOffer/userOffer.service';
import { ReferralService } from '../referral/referral.service';
import { BalanceChangeReasonEnum, BalanceChangeTypeEnum } from '../balanceTransaction/types/balanceTransaction.type';
import { ReferralEarning } from '../referralEarning/entities/referralEarning.entity';
import { ReferralCommissionWithdrawal } from '../referralEarning/entities/referralCommissionWithdrawal.entity';
import { ReferralEarningLink } from '../referralEarning/entities/referralEarningLink.entity';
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
    @InjectRepository(ReferralEarning, 'postgres')
    private readonly referralEarningRepository: Repository<ReferralEarning>,
    @InjectRepository(ReferralCommissionWithdrawal, 'postgres')
    private readonly commissionWithdrawalRepository: Repository<ReferralCommissionWithdrawal>,
    @InjectRepository(ReferralEarningLink, 'postgres')
    private readonly earningLinkRepository: Repository<ReferralEarningLink>,
  ) { }

  async getCommisionReferrerUserUid(referrerUserUid: string, tier: number): Promise<number> {
    const unwithdrawnEarnings = await this.referralEarningRepository
      .createQueryBuilder('earning')
      .select('SUM(earning.amount)', 'total')
      .where('earning.referrerUserUid = :referrerUserUid', { referrerUserUid })
      .andWhere('earning.isWithdrawn = :isWithdrawn', { isWithdrawn: false })
      .andWhere('earning.type = :credit', { credit: BalanceChangeTypeEnum.Credit })
      .getRawOne<{ total: string | null }>();

    const totalRawEarnings = unwithdrawnEarnings?.total ? Number(unwithdrawnEarnings.total) : 0;

    const { percent } = getTierInfo(tier);
    const availableCommission = totalRawEarnings * percent;

    return availableCommission < 0 ? 0 : availableCommission;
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
    const claimedAmount = amount;
    if (claimedAmount <= 0) {
      throw new BadRequestException('Claimed amount must be greater than zero.');
    }
    return await this.dataSource.manager.transaction(async (manager) => {
      const earningRepo = manager.getRepository(ReferralEarning);
      const withdrawalRepo = manager.getRepository(ReferralCommissionWithdrawal);
      const linkRepo = manager.getRepository(ReferralEarningLink);

      const unwithdrawnEarnings = await earningRepo.find({
        where: {
          referrerUserUid: userUid,
          isWithdrawn: false,
        },
        order: { createdAt: 'ASC' },
      });
      console.log(unwithdrawnEarnings);
      if (unwithdrawnEarnings.length === 0) {
        throw new BadRequestException('No unwithdrawn earnings available.');
      }

      const totalRawEarnings = unwithdrawnEarnings.reduce((sum, earning) => {
        const amount = Number(earning.amount);
        return sum + (earning.type === BalanceChangeTypeEnum.Credit ? amount : -amount);
      }, 0);

      if (totalRawEarnings <= 0) {
        throw new BadRequestException('Total raw earnings must be greater than zero.');
      }

      const withdrawal = withdrawalRepo.create({
        referrerUserUid: userUid,
        totalRawEarnings,
        tierPercentUsed: percent,
        commissionReceived: claimedAmount,
        createdAt: new Date(),
      });
      const savedWithdrawal = await withdrawalRepo.save(withdrawal);

      if (unwithdrawnEarnings.length > 0) {
        const links = unwithdrawnEarnings.map(earning =>
          linkRepo.create({
            commissionWithdrawalId: savedWithdrawal.id,
            earningId: earning.id,
          }),
        );
        await linkRepo.save(links);

        const earningIds = unwithdrawnEarnings.map(e => e.id);
        await earningRepo.update(
          { id: In(earningIds) },
          { isWithdrawn: true },
        );
      }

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
    tier: number,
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
    const { percent } = getTierInfo(tier);

    const referredUsersWithInfo: UserReferredDto[] = await Promise.all(
      paginatedReferredUsers.map(async ({ referredUserUid, createdAt }) => {
        const user = await this.userService.findOne(referredUserUid);
        const earnings = referredUsersEarnedMoney.find(e => e.referredUserUid === referredUserUid);
        const countCompletedOffers = await this.userOfferService.getCompletedUserOfferCountByUserUid(referredUserUid);

        const paidRow = await this.earningLinkRepository
          .createQueryBuilder('link')
          .leftJoin(ReferralEarning, 'earning', 'earning.id = link.earningId')
          .leftJoin(ReferralCommissionWithdrawal, 'withdrawal', 'withdrawal.id = link.commissionWithdrawalId')
          .select('SUM(withdrawal.commissionReceived * earning.amount / withdrawal.totalRawEarnings)', 'paid')
          .where('earning.referrerUserUid = :uid', { uid })
          .andWhere('earning.referredUserUid = :refUser', { refUser: referredUserUid })
          .getRawOne<{ paid: string | null }>();

        const commissionPaid = paidRow?.paid ? Number(paidRow.paid) : 0;

        const pendingRow = await this.referralEarningRepository
          .createQueryBuilder('earning')
          .select('SUM(earning.amount)', 'pendingRaw')
          .where('earning.referrerUserUid = :uid', { uid })
          .andWhere('earning.referredUserUid = :refUser', { refUser: referredUserUid })
          .andWhere('earning.isWithdrawn = :isWithdrawn', { isWithdrawn: false })
          .andWhere('earning.type = :credit', { credit: BalanceChangeTypeEnum.Credit })
          .getRawOne<{ pendingRaw: string | null }>();

        const pendingRaw = pendingRow?.pendingRaw ? Number(pendingRow.pendingRaw) : 0;
        const commissionPending = pendingRaw * percent;
        const totalCommission = commissionPaid + commissionPending;

        return {
          referrerUserUid: uid,
          referredUserUid,
          user: {
            email: user?.email || 'Unknown',
            name: user?.name || 'Unknown',
            avatarUrl: user?.avatarUrl || '',
            totalEarned: earnings?.totalEarnings || 0,
            commissionPaid,
            commissionPending,
            totalCommission,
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
