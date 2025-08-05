import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { Earning } from './entities/earnings.entity';

@Injectable()
export class EarningService {
  constructor(
    @InjectRepository(Earning, 'mongo')
    private readonly earningRepository: Repository<Earning>,
  ) { }

  async getTotalEarnings(): Promise<number> {
    const earnings = await this.earningRepository.find();
    return earnings.reduce((sum, earning) => sum + earning.rewardAmount, 0);
  }

  async getEarningsYesterday(): Promise<number> {
    const now = new Date();
    const yesterdayStart = new Date(now);
    yesterdayStart.setDate(now.getDate() - 1);
    yesterdayStart.setHours(0, 0, 0, 0);

    const yesterdayEnd = new Date(yesterdayStart);
    yesterdayEnd.setHours(23, 59, 59, 999);

    const earnings = await this.earningRepository.find({
      where: { issuedAt: Between(yesterdayStart, yesterdayEnd) },
    });

    return earnings.reduce((sum, earning) => sum + earning.rewardAmount, 0);
  }
}
