import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { UserService } from '@/modules/user/user.service';
import { Cashout } from './entities/cashout.entity';

@Injectable()
export class CashoutService {
  constructor(
    @InjectRepository(Cashout)
    private readonly cashoutRepository: Repository<Cashout>,
    private readonly userService: UserService,
  ) { }

  async getCashoutsCountYesterday(): Promise<number> {
    const now = new Date();
    const yesterdayStart = new Date(now);
    yesterdayStart.setDate(now.getDate() - 1);
    yesterdayStart.setHours(0, 0, 0, 0);

    const yesterdayEnd = new Date(yesterdayStart);
    yesterdayEnd.setHours(23, 59, 59, 999);

    const cashouts = await this.cashoutRepository.find({
      where: { completedAt: Between(yesterdayStart, yesterdayEnd) },
    });

    const totalAmount = cashouts.reduce((sum, cashout) => sum + cashout.amount, 0);
    return totalAmount;
  }

  async getAverageTimeToFirstCashout(): Promise<number> {
    const users = await this.userService.findAll();
    if (users.length === 0) return 0;

    let totalTime = 0;
    let count = 0;

    for (const user of users) {
      const firstCashout = await this.cashoutRepository.findOne({
        where: { userId: user.id },
        order: { completedAt: 'ASC' },
      });

      if (firstCashout) {
        const timeDiff = firstCashout.completedAt.getTime() - user.createdAt.getTime();
        totalTime += timeDiff;
        count++;
      }
    }

    return count > 0 ? totalTime / count : 0;
  }
}
