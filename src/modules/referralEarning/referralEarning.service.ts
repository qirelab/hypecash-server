import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MongoRepository, Repository } from 'typeorm';
import { ReferralService } from '../referral/referral.service';
import { ReferralEarning } from './entities/referralEarning.entity';

@Injectable()
export class ReferralEarningService {
  constructor(
    @InjectRepository(ReferralEarning, 'mongo')
    private readonly referralEarningRepository: Repository<ReferralEarning>,
    @InjectRepository(ReferralEarning, 'mongo')
    private readonly referralEarningRepositoryMongo: MongoRepository<ReferralEarning>,
    private readonly referralService: ReferralService,
  ) { }

  async findReferrerAndCreateReferralEarning(
    referredUserUid: string,
    amount: number,
    type: 'credit' | 'debit',
    reason: string,
    relatedEntityId?: string,
  ): Promise<ReferralEarning | undefined> {
    const referral = await this.referralService.findByReferredUserUid(referredUserUid);

    if (!referral) return undefined;

    const referralEarning = this.referralEarningRepository.create({
      referrerUserUid: referral.referrerUserUid,
      referredUserUid: referredUserUid,
      relatedEntityId,
      type,
      reason,
      amount,
      createdAt: new Date(),
    });
    return await this.referralEarningRepository.save(referralEarning);
  }

  async calculateReferralEarnings(referrerUserUid: string, fromDate?: Date): Promise<number> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const matchStage: Record<string, any> = {
      referrerUserUid,
      type: { $in: ['credit', 'debit'] },
    };

    if (fromDate) {
      matchStage.createdAt = { $gte: fromDate };
    }

    const result = await this.referralEarningRepositoryMongo.aggregate([
      {
        $match: matchStage,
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

  async getReferralEarningsByReferrer(referrerUid: string): Promise<
    { referredUserUid: string; totalEarnings: number }[]
  > {
    const pipeline = [
      {
        $match: {
          referrerUserUid: referrerUid,
        },
      },
      {
        $group: {
          _id: '$referredUserUid',
          totalCredit: {
            $sum: {
              $cond: [{ $eq: ['$type', 'credit'] }, '$amount', 0],
            },
          },
          totalDebit: {
            $sum: {
              $cond: [{ $eq: ['$type', 'debit'] }, '$amount', 0],
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          referredUserUid: '$_id',
          totalEarnings: { $subtract: ['$totalCredit', '$totalDebit'] },
        },
      },
      {
        $sort: { totalEarnings: -1 },
      },
    ];

    return this.referralEarningRepositoryMongo
      .aggregate(pipeline)
      .toArray() as unknown as { referredUserUid: string; totalEarnings: number }[];
  }

  async getChartEarnings(referrerUserUid: string, lastDays: number = 30): Promise<
    { amount: number; createAt: Date }[]
  > {
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - lastDays);

    const pipeline = [
      {
        $match: {
          referrerUserUid,
          createdAt: { $gte: fromDate },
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
          dateOnly: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$createdAt',
            },
          },
        },
      },
      {
        $group: {
          _id: '$dateOnly',
          totalAmount: { $sum: '$signedAmount' },
          date: { $first: '$dateOnly' },
        },
      },
      {
        $project: {
          _id: 0,
          amount: '$totalAmount',
          createAt: { $dateFromString: { dateString: '$date' } },
        },
      },
      {
        $sort: { createAt: 1 },
      },
    ];

    return this.referralEarningRepositoryMongo
      .aggregate(pipeline)
      .toArray() as unknown as { amount: number; createAt: Date }[];
  }
}
