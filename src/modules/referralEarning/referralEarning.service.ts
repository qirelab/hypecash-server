import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { ReferralService } from '../referral/referral.service';
import { BalanceChangeReasonEnum, BalanceChangeTypeEnum } from '../balanceTransaction/types/balanceTransaction.type';
import { ReferralEarning } from './entities/referralEarning.entity';

@Injectable()
export class ReferralEarningService {
  constructor(
    @InjectRepository(ReferralEarning, 'postgres')
    private readonly referralEarningRepository: Repository<ReferralEarning>,
    private readonly referralService: ReferralService,
  ) { }

  async findReferrerAndCreateReferralEarning(params: {
    referredUserUid: string,
    amount: number,
    type: BalanceChangeTypeEnum,
    reason: BalanceChangeReasonEnum,
    relatedEntityId?: string,
    reasonCustom?: string,
  },
  manager?: EntityManager,
  ): Promise<ReferralEarning | undefined> {
    const { referredUserUid, amount, type, reason, reasonCustom, relatedEntityId } = params;
    const referral = await this.referralService.findByReferredUserUid(referredUserUid);
    const repo = manager ? manager.getRepository(ReferralEarning) : this.referralEarningRepository;

    if (!referral) return undefined;

    const referralEarning = repo.create({
      referrerUserUid: referral.referrerUserUid,
      referredUserUid: referredUserUid,
      relatedEntityId,
      type,
      reason,
      reasonCustom,
      amount,
      createdAt: new Date(),
    });
    return await repo.save(referralEarning);
  }

  async calculateReferralEarnings(referrerUserUid: string, fromDate?: Date): Promise<number> {
    const qb = this.referralEarningRepository
      .createQueryBuilder('earning')
      .select(`
    SUM(
      CASE 
        WHEN earning.type = :credit THEN earning.amount
        WHEN earning.type = :debit THEN -earning.amount
        ELSE 0
      END
    )`,
      'total',
      )
      .where('earning.referrerUserUid = :referrerUserUid', { referrerUserUid })
      .andWhere('earning.type IN (:...types)', {
        types: [BalanceChangeTypeEnum.Credit, BalanceChangeTypeEnum.Debit],
      })
      .setParameters({
        credit: BalanceChangeTypeEnum.Credit,
        debit: BalanceChangeTypeEnum.Debit,
      });

    if (fromDate) {
      qb.andWhere('earning.createdAt >= :fromDate', { fromDate });
    }

    const result = await qb.getRawOne<{ total: string | null }>();

    return result?.total ? Number(result.total) : 0;
  }

  async getReferralEarningsByReferrer(referrerUid: string): Promise<
    { referredUserUid: string; totalEarnings: number }[]
  > {
    const rawRows = await this.referralEarningRepository
      .createQueryBuilder('earning')
      .select('earning.referredUserUid', 'referredUserUid')
      .addSelect(
        `SUM(
      CASE 
        WHEN earning.type = :credit THEN earning.amount
        WHEN earning.type = :debit THEN -earning.amount
        ELSE 0
      END
    )`,
        'totalEarnings',
      )
      .where('earning.referrerUserUid = :referrerUid', { referrerUid })
      .setParameters({
        credit: BalanceChangeTypeEnum.Credit,
        debit: BalanceChangeTypeEnum.Debit,
      })
      .groupBy('earning.referredUserUid')
      .orderBy('"totalEarnings"', 'DESC')
      .getRawMany<{ referredUserUid: string; totalEarnings: string }>();

    return rawRows.map(row => ({
      referredUserUid: row.referredUserUid,
      totalEarnings: Number(row.totalEarnings),
    }));
  }

  async getChartEarnings(
    referrerUserUid: string,
    lastDays: number = 30,
  ): Promise<{ amount: number; createAt: Date }[]> {
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - lastDays);

    const rawRows = await this.referralEarningRepository
      .createQueryBuilder('tx')
      .select('DATE(tx."createdAt")', 'createAt')
      .addSelect(
        `SUM(CASE WHEN tx.type = :credit THEN tx.amount ELSE -tx.amount END)`,
        'amount',
      )
      .where('tx.referrerUserUid = :referrerUserUid', { referrerUserUid })
      .andWhere('tx.createdAt >= :fromDate', { fromDate })
      .setParameter('credit', BalanceChangeTypeEnum.Credit)
      .groupBy('DATE(tx."createdAt")')
      .orderBy('"createAt"', 'ASC')
      .getRawMany<{ createAt: Date; amount: string }>();
    return rawRows.map(row => {
      const date = new Date(row.createAt);
      date.setDate(date.getDate() + 1);
      return {
        createAt: date,
        amount: Number(row.amount),
      };
    });
  }
}
