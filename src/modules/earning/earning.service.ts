import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { PaginatedResponse } from '@/api-contracts';
import { UserTask } from '../userTask/entities/usertask.entity';
import { Earning } from './entities/earnings.entity';

interface UserEarningsWhereConditions {
  userUid: string;
  status?: string;
}

@Injectable()
export class EarningService {
  constructor(
    @InjectRepository(Earning)
    private readonly earningRepository: Repository<Earning>,
    @InjectRepository(UserTask)
    private readonly userTaskRepository: Repository<UserTask>,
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

  async getUserEarningsOffers(
    userUid: string,
    status?: string,
    limit?: number,
    offset?: number,
  ): Promise<PaginatedResponse<UserTask>> {
    const where: UserEarningsWhereConditions = { userUid };
    if (status) {
      where.status = status;
    }
    const [userTasks, total] = await this.userTaskRepository.findAndCount({
      where,
      take: limit,
      skip: offset,
    });
    return {
      data: userTasks,
      meta: {
        total,
        limit: limit || userTasks.length,
        offset: offset || 0,
      },
    };
  }
}
