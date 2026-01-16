import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, EntityManager, In, MoreThanOrEqual, Repository } from 'typeorm';
import { BalanceTransaction } from './entities/balanceTransaction.entity';
import { BalanceChangeReasonEnum, BalanceChangeTypeEnum } from './types/balanceTransaction.type';

@Injectable()
export class BalanceTransactionService {
  constructor(
    @InjectRepository(BalanceTransaction, 'postgres')
    private readonly balanceTransactionRepository: Repository<BalanceTransaction>,
  ) { }

  async findTransactionByUserUid(userUid: string): Promise<BalanceTransaction | null> {
    return await this.balanceTransactionRepository.findOne({ where: { userUid } });
  }

  async createTransaction(
    data: {
      userUid: string;
      amount: number;
      type: BalanceChangeTypeEnum;
      reason: BalanceChangeReasonEnum;
      reasonCustom?: string;
      relatedEntityId?: string;
    },
    manager?: EntityManager,
  ): Promise<BalanceTransaction> {
    const repo = manager ? manager.getRepository(BalanceTransaction) : this.balanceTransactionRepository;
    const transaction = repo.create({
      ...data,
      createdAt: new Date(),
    });

    return await repo.save(transaction);
  }

  async getTotalEarnedByUserUid(userUid: string): Promise<number> {
    const result = await this.balanceTransactionRepository
      .createQueryBuilder('tx')
      .select(
        `SUM(
          CASE
            WHEN tx.type = :credit THEN tx.amount
            WHEN tx.type = :debit THEN -tx.amount
            ELSE 0
          END
        )`,
        'total',
      )
      .where('tx.userUid = :userUid', { userUid })
      .andWhere('tx.reason != :reason', { reason: BalanceChangeReasonEnum.Cashout })
      .setParameters({
        credit: BalanceChangeTypeEnum.Credit,
        debit: BalanceChangeTypeEnum.Debit,
      })
      .getRawOne();

    return Number(result?.total) || 0;
  }

  async getTotalEarnedByUserUidThirtyDaysAgo(userUid: string): Promise<number> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const result = await this.balanceTransactionRepository
      .createQueryBuilder('tx')
      .select(
        `SUM(
          CASE
            WHEN tx.type = :credit THEN tx.amount
            WHEN tx.type = :debit THEN -tx.amount
            ELSE 0
          END
        )`,
        'total',
      )
      .where('tx.userUid = :userUid', { userUid })
      .andWhere('tx.reason != :reason', { reason: BalanceChangeReasonEnum.Cashout })
      .andWhere('tx.createdAt >= :thirtyDaysAgo', { thirtyDaysAgo })
      .setParameters({
        credit: BalanceChangeTypeEnum.Credit,
        debit: BalanceChangeTypeEnum.Debit,
      })
      .getRawOne();

    return Number(result?.total) || 0;
  }

  async findLastAffiliateClaimDate(userUid: string): Promise<Date | null> {
    const lastClaim = await this.balanceTransactionRepository.findOne({
      where: {
        userUid,
        reason: BalanceChangeReasonEnum.AffiliatesClaim,
      },
      order: {
        createdAt: 'DESC',
      },
    });

    return lastClaim?.createdAt || null;
  }

  async getTotalAffiliateClaimsByUserWithLimit(): Promise<{ userUid: string; totalAmount: number; position: number }[]> {
    const raw = await this.balanceTransactionRepository
      .createQueryBuilder('tx')
      .select('tx.userUid', 'userUid')
      .addSelect('SUM(tx.amount)', 'totalAmount')
      .addSelect('DENSE_RANK() OVER (ORDER BY SUM(tx.amount) DESC)', 'position')
      .where('tx.type = :type', { type: BalanceChangeTypeEnum.Credit })
      .andWhere('tx.reason = :reason', { reason: BalanceChangeReasonEnum.AffiliatesClaim })
      .groupBy('tx.userUid')
      .orderBy('position', 'ASC')
      .limit(20)
      .getRawMany();

    return raw.map((r) => ({
      userUid: r.userUid,
      totalAmount: Number(r.totalAmount),
      position: Number(r.position),
    }));
  }

  async calculateReferralClaims(userUid: string): Promise<number> {
    const result = await this.balanceTransactionRepository
      .createQueryBuilder('tx')
      .select(
        `SUM(
        CASE
          WHEN tx.type = :credit THEN tx.amount
          ELSE -tx.amount
        END
      )`,
        'total',
      )
      .where('tx.userUid = :userUid', { userUid })
      .andWhere('tx.reason = :reason', { reason: BalanceChangeReasonEnum.AffiliatesClaim })
      .setParameter('credit', BalanceChangeTypeEnum.Credit)
      .getRawOne();

    return Number(result?.total) || 0;
  }

  async calculateReferralClaimsBetweenDates(
    userUid: string,
    startDate: Date,
    endDate?: Date,
  ): Promise<number> {
    const qb = this.balanceTransactionRepository
      .createQueryBuilder('tx')
      .select(
        `SUM(
        CASE
          WHEN tx.type = :credit THEN tx.amount
          ELSE -tx.amount
        END
      )`,
        'total',
      )
      .where('tx.userUid = :userUid', { userUid })
      .andWhere('tx.reason = :reason', { reason: BalanceChangeReasonEnum.AffiliatesClaim })
      .andWhere('tx.createdAt >= :startDate', { startDate })
      .setParameter('credit', BalanceChangeTypeEnum.Credit);

    if (endDate) {
      qb.andWhere('tx.createdAt <= :endDate', { endDate });
    }

    const result = await qb.getRawOne();

    return Number(result?.total) || 0;
  }

  async getEarningsYesterday(): Promise<number> {
    const now = new Date();
    const yesterdayStart = new Date(now);
    yesterdayStart.setDate(now.getDate() - 1);
    yesterdayStart.setHours(0, 0, 0, 0);

    const yesterdayEnd = new Date(yesterdayStart);
    yesterdayEnd.setHours(23, 59, 59, 999);

    const result = await this.balanceTransactionRepository
      .createQueryBuilder('tx')
      .select('SUM(tx.amount)', 'total')
      .where('tx.type = :type', { type: BalanceChangeTypeEnum.Credit })
      .andWhere('tx.createdAt >= :start', { start: yesterdayStart })
      .andWhere('tx.createdAt <= :end', { end: yesterdayEnd })
      .getRawOne();
    return Number(result?.total) || 0;
  }

  async getTotalEarnings(): Promise<number> {
    const result = await this.balanceTransactionRepository
      .createQueryBuilder('tx')
      .select('SUM(tx.amount)', 'total')
      .where('tx.type = :type', { type: BalanceChangeTypeEnum.Credit })
      .getRawOne();

    return Number(result?.total) || 0;
  }

  async getTotalEarningsFromTasksCompleted(limit: number, offset: number, from: number | Date, to: number | Date) {
    const baseQuery = this.balanceTransactionRepository
      .createQueryBuilder('tx')
      .leftJoin('tx.user', 'user')
      .where('tx.type = :type', { type: 'credit' })
      .andWhere('tx.reason = :reason', { reason: BalanceChangeReasonEnum.TaskCompleted })
      .groupBy('tx.userUid')
      .addGroupBy('user.id');

    if (from) {
      baseQuery.andWhere('tx.createdAt >= :from', { from });
    }
    if (to) {
      baseQuery.andWhere('tx.createdAt <= :to', { to });
    }

    const totalUsersQb = await this.balanceTransactionRepository
      .createQueryBuilder('tx')
      .select('COUNT(DISTINCT tx.userUid)', 'count')
      .where('tx.type = :type', { type: 'credit' })
      .andWhere('tx.reason = :reason', { reason: BalanceChangeReasonEnum.TaskCompleted });

    if (from) {
      totalUsersQb.andWhere('tx.createdAt >= :from', { from });
    }
    if (to) {
      totalUsersQb.andWhere('tx.createdAt <= :to', { to });
    }

    const totalUsersResult = await totalUsersQb.getRawOne();
    const totalUsers = Number(totalUsersResult.count);

    const results = await baseQuery
      .select([
        'user.id AS user_id',
        'user.uid AS user_uid',
        'user.name AS user_name',
        'user.email AS user_email',
        'user.avatarUrl AS user_avatarUrl',
        'SUM(tx.amount) AS total',
      ])
      .having('SUM(tx.amount) > 0')
      .orderBy('total', 'DESC')
      .offset(offset)
      .limit(limit)
      .getRawMany();

    const totalEarnings = results.map((result) => ({
      user: {
        id: result.user_id,
        uid: result.user_uid,
        name: result.user_name,
        email: result.user_email,
        avatarUrl: result.user_avatarurl,
      },
      totalEarnings: Number(result.total),
    }));

    return {
      meta: {
        total: Number(totalUsers),
        offset,
        limit,
      },
      data: totalEarnings,
    };
  }

  async getUserPositionInLeaderboard(
    userUid: string,
    from?: Date,
    to?: Date,
  ): Promise<number> {
    const userEarnings = await this.getTotalEarnedByUserUidBetweenDates({
      userUid,
      startDate: from || new Date(0),
      endDate: to,
      reasons: [BalanceChangeReasonEnum.TaskCompleted],
    });

    if (userEarnings <= 0) {
      return 0;
    }

    const qb = this.balanceTransactionRepository
      .createQueryBuilder('tx')
      .select('tx.userUid', 'userUid')
      .where('tx.type = :type', { type: BalanceChangeTypeEnum.Credit })
      .andWhere('tx.reason = :reason', { reason: BalanceChangeReasonEnum.TaskCompleted })
      .groupBy('tx.userUid')
      .having('SUM(tx.amount) > :userEarnings', { userEarnings });

    if (from) {
      qb.andWhere('tx.createdAt >= :from', { from });
    }
    if (to) {
      qb.andWhere('tx.createdAt <= :to', { to });
    }

    const usersAbove = await qb.getRawMany();
    return usersAbove.length + 1;
  }

  async hasTransactionInDateRange(
    userUid: string,
    reason: BalanceChangeReasonEnum,
    startDate: Date,
    endDate?: Date,
  ): Promise<boolean> {
    const where = {
      userUid,
      reason,
      createdAt: MoreThanOrEqual(startDate),
    };

    if (endDate) {
      where.createdAt = Between(startDate, endDate);
    }

    const count = await this.balanceTransactionRepository.count({ where });

    return count > 0;
  }

  async getTotalEarnedByUserUidBetweenDates({
    userUid,
    startDate,
    endDate,
    reasons,
    manager,
  }: {
    userUid: string;
    startDate: Date;
    endDate?: Date;
    reasons?: BalanceChangeReasonEnum[];
    manager?: EntityManager;
  }): Promise<number> {
    const balanceTransactionRepo = manager ? manager.getRepository(BalanceTransaction) : this.balanceTransactionRepository;

    const end = endDate ?? new Date();

    const qb = balanceTransactionRepo
      .createQueryBuilder('tx')
      .select(
        `SUM(
          CASE
            WHEN tx.type = :credit THEN tx.amount
            WHEN tx.type = :debit THEN -tx.amount
            ELSE 0
          END
        )`,
        'total',
      )
      .where('tx.userUid = :userUid', { userUid })
      .andWhere('tx.createdAt >= :startDate', { startDate })
      .andWhere('tx.createdAt <= :endDate', { endDate: end })
      .setParameters({
        credit: BalanceChangeTypeEnum.Credit,
        debit: BalanceChangeTypeEnum.Debit,
      });

    if (reasons && reasons.length > 0) {
      qb.andWhere('tx.reason IN (:...reasons)', { reasons });
    } else {
      qb.andWhere('tx.reason != :cashout', { cashout: BalanceChangeReasonEnum.Cashout });
    }

    const result = await qb.getRawOne();
    return Number(result?.total) || 0;
  }

  // only for test, must be deleted
  async deleteTodaysEarnings(userUid: string, manager?: EntityManager): Promise<number> {
    const repo = manager ? manager.getRepository(BalanceTransaction) : this.balanceTransactionRepository;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const result = await repo.delete({
      userUid,
      createdAt: MoreThanOrEqual(startOfToday),
    });

    return result.affected ?? 0;
  }
  //////////////////////////////////////////

  async getTopThreeWins(): Promise<{
    userUid: string;
    name: string;
    avatarUrl: string;
    balance: number;
    winsLast24h: number;
  }[]> {
    const hours = 24 * 60 * 60 * 1000;
    const now = new Date();
    const start = new Date(now.getTime() - hours);

    const qb = this.balanceTransactionRepository
      .createQueryBuilder('tx')
      .innerJoin('users', 'u', 'u.uid = tx.userUid')
      .select('tx.userUid', 'userUid')
      .addSelect('u.name', 'name')
      .addSelect('u.avatarUrl', 'avatarUrl')
      .addSelect('u.balance', 'balance')
      .addSelect('SUM(tx.amount)', 'wins')
      .where('tx.createdAt >= :start', { start })
      .andWhere('tx.type = :credit', { credit: BalanceChangeTypeEnum.Credit })
      .andWhere('tx.reason = :reason', { reason: BalanceChangeReasonEnum.DailyBonusLadder })
      .groupBy('tx.userUid')
      .addGroupBy('u.name')
      .addGroupBy('u.avatarUrl')
      .addGroupBy('u.balance')
      .having('SUM(tx.amount) > 0')
      .orderBy('wins', 'DESC')
      .limit(3);

    const rows = await qb.getRawMany();
    return rows.map(r => ({
      userUid: r.userUid,
      name: r.name,
      avatarUrl: r.avatarUrl,
      balance: Number(r.balance),
      winsLast24h: Number(r.wins),
    }));
  }

  async getUserRewards(
    userUid: string,
    limit?: number,
    offset?: number,
  ): Promise<{
    meta: { total: number; offset: number; limit: number };
    data: BalanceTransaction[];
  }> {
    const where = {
      userUid,
      reason: In([
        BalanceChangeReasonEnum.LeaderboardPrize,
        BalanceChangeReasonEnum.DailyBonusLadder,
        BalanceChangeReasonEnum.BonusCode,
        BalanceChangeReasonEnum.SevenDaysStreak,
        BalanceChangeReasonEnum.RewardsClaim,
      ]),
    };

    const [rewards, total] = await this.balanceTransactionRepository.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: offset || 0,
      take: limit && limit > 0 ? limit : undefined,
    });

    return {
      meta: {
        total,
        offset: offset || 0,
        limit: limit && limit > 0 ? limit : total,
      },
      data: rewards,
    };
  }
}
