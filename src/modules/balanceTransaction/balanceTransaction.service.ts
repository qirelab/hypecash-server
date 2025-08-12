import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BalanceTransaction } from './entities/balanceTransaction.entity';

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
    type: 'credit' | 'debit';
    reason: string;
    relatedEntityId?: string;
  }): Promise<BalanceTransaction> {
    const transaction = this.balanceTransactionRepository.create({
      ...data,
      createdAt: new Date(),
    });

    return await this.balanceTransactionRepository.save(transaction);
  }

  async getTotalEarnedByUserUid(userUid: string): Promise<number> {
    const result = await this.balanceTransactionRepository
      .createQueryBuilder('tx')
      .select(`
      SUM(
        CASE 
          WHEN tx.type = 'credit' THEN tx.amount
          WHEN tx.type = 'debit' THEN -tx.amount
          ELSE 0
        END
      )`, 'total')
      .where('tx.userUid = :userUid', { userUid })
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
          WHEN tx.type = 'credit' THEN tx.amount
          WHEN tx.type = 'debit' THEN -tx.amount
          ELSE 0
        END
      )`, 'total')
      .where('tx.userUid = :userUid', { userUid })
      .andWhere('tx.createdAt >= :thirtyDaysAgo', { thirtyDaysAgo })
      .getRawOne();

    return Number(result?.total) || 0;
  }

  async findLastAffiliateClaimDate(userUid: string): Promise<Date | null> {
    const lastClaim = await this.balanceTransactionRepository.findOne({
      where: {
        userUid,
        reason: 'affiliates_claim',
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
      .where('tx.type = :type', { type: 'credit' })
      .andWhere('tx.reason = :reason', { reason: 'affiliates_claim' })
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
        `SUM(CASE
        WHEN tx.type = 'credit' THEN tx.amount
        ELSE -tx.amount
      END)`,
        'total',
      )
      .where('tx.userUid = :userUid', { userUid })
      .andWhere('tx.reason = :reason', { reason: 'affiliates_claim' })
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
      .where('tx.type = :type', { type: 'credit' })
      .andWhere('tx.createdAt >= :start', { start: yesterdayStart })
      .andWhere('tx.createdAt <= :end', { end: yesterdayEnd })
      .getRawOne();
    console.log(result);
    return Number(result?.total) || 0;
  }

  async getTotalEarnings(): Promise<number> {
    const result = await this.balanceTransactionRepository
      .createQueryBuilder('tx')
      .select('SUM(tx.amount)', 'total')
      .where('tx.type = :type', { type: 'credit' })
      .getRawOne();

    return Number(result?.total) || 0;
  }
}
