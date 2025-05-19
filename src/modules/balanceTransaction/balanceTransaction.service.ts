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
}
