import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MongoRepository, Repository } from 'typeorm';
import { BalanceTransaction } from './entities/balanceTransaction.entity';

@Injectable()
export class BalanceTransactionService {
  constructor(
    @InjectRepository(BalanceTransaction)
    private readonly balanceTransactionRepository: Repository<BalanceTransaction>,
    @InjectRepository(BalanceTransaction)
    private readonly balanceTransactionRepositoryMongo: MongoRepository<BalanceTransaction>,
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
    const transactions = await this.balanceTransactionRepository.find({
      where: {
        userUid,
        type: 'credit',
      },
      select: ['amount'],
    });

    const total = transactions.reduce((sum, tx) => sum + (tx.amount || 0), 0);
    return total;
  }

  async getTotalEarnedByUserUidThirtyDaysAgo(userUid: string): Promise<number> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const transactions = await this.balanceTransactionRepositoryMongo.find({
      where: {
        userUid,
        type: 'credit',
        createdAt: { $gte: thirtyDaysAgo },
      },
      select: ['amount'],
    });

    const total = transactions.reduce((sum, tx) => sum + (tx.amount || 0), 0);
    return total;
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

  async getTotalAffiliateClaimsByUserWithLimit(): Promise<{ userUid: string; totalAmount: number, position: number }[]> {
    const pipeline = [
      {
        $match: {
          type: 'credit',
          reason: 'affiliates_claim',
        },
      },
      {
        $group: {
          _id: '$userUid',
          totalAmount: { $sum: '$amount' },
        },
      },
      {
        $setWindowFields: {
          sortBy: { totalAmount: -1 },
          output: {
            position: {
              $denseRank: {},
            },
          },
        },
      },
      {
        $match: {
          position: { $lte: 20 },
        },
      },
      {
        $project: {
          _id: 0,
          userUid: '$_id',
          totalAmount: 1,
          position: 1,
        },
      },
    ];

    return this.balanceTransactionRepositoryMongo
      .aggregate(pipeline)
      .toArray() as unknown as { userUid: string; totalAmount: number, position: number }[];
  }

  async calculateReferralClaims(userUid: string): Promise<number> {
    const result = await this.balanceTransactionRepositoryMongo.aggregate([
      {
        $match: {
          userUid,
          type: 'credit',
          reason: 'affiliates_claim',
        },
      },
      {
        $project: {
          amount: 1,
          type: 1,
          signedAmount: {
            $cond: [
              { $eq: ['$type', 'credit'] },
              '$amount',
              { $multiply: ['$amount', -1] },
            ],
          },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$signedAmount' },
        },
      },
    ]).toArray() as unknown as { total: number }[];

    return result[0]?.total || 0;
  }
}
