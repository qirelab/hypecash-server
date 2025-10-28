import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, MoreThanOrEqual, Repository } from 'typeorm';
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

  async createTransaction(data: {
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
      .select(`
    SUM(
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
      .select(`
    SUM(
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

  async getTotalAffiliateClaimsByUserWithLimit(): Promise<
    { userUid: string; totalAmount: number; position: number }[]
    > {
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

    return raw.map(r => ({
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

  async getTotalEarnedByUserUidBetweenDates({
    userUid, startDate, endDate, reasons, manager,
  }: {
    userUid: string,
    startDate: Date,
    endDate?: Date,
    reasons?: BalanceChangeReasonEnum[],
    manager?: EntityManager,
  }): Promise<number> {
    const balanceTransactionRepo = manager ?
      manager.getRepository(BalanceTransaction) :
      this.balanceTransactionRepository;

    const end = endDate ?? new Date();

    const qb = balanceTransactionRepo
      .createQueryBuilder('tx')
      .select(`
      SUM(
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
    const repo = manager
      ? manager.getRepository(BalanceTransaction)
      : this.balanceTransactionRepository;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const result = await repo.delete({
      userUid,
      createdAt: MoreThanOrEqual(startOfToday),
    });

    return result.affected ?? 0;
  }
  //////////////////////////////////////////
}
