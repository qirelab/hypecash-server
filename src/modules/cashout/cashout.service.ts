import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, MongoRepository, Repository } from 'typeorm';
import { UserService } from '@/modules/user/user.service';
import { NotificationsGateway } from '@/notification/gateways/notification.gateway';
import { Cashout } from './entities/cashout.entity';
import { CashoutWithUser } from './types/cashout.type';

@Injectable()
export class CashoutService {
  constructor(
    @InjectRepository(Cashout)
    private readonly cashoutRepository: MongoRepository<Cashout>,
    private readonly userService: UserService,
    private readonly notificationsGateway: NotificationsGateway,
  ) { }

  async findAll(limit: number, offset: number): Promise<CashoutWithUser[]> {
    const cashouts = await this.cashoutRepository.find({
      skip: offset,
      take: limit,
      order: { completedAt: 'DESC' },
    });

    return cashouts.map(cashout => ({
      id: cashout.id.toString(),
      amount: cashout.amount,
      method: cashout.method,
      completedAt: new Date(cashout.completedAt),
      name: cashout.user!.name,
      avatarUrl: cashout.user!.avatarUrl || '',
    }));
  }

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
    const results = await this.cashoutRepository.aggregate([
      {
        $sort: { completedAt: 1 }
      },
      {
        $group: {
          _id: "$userId",
          firstCashout: { $first: "$$ROOT" }
        }
      },
      {
        $replaceRoot: { newRoot: "$firstCashout" }
      },
      {
        $limit: 10
      }
    ]).toArray();
    let totalTime = 0;
    let count = 0;
    for (const result of results) {
      const registrationDate = new Date(result.user.createdAt);
      const cashoutDate = new Date(result.completedAt);
      const timeDiff = cashoutDate.getTime() - registrationDate.getTime();
      if (timeDiff > 0) {
        totalTime += timeDiff;
        count++;
      }
    }
    return count > 0 ? totalTime / count : 0;
  }

  async create(cashoutData: Partial<Cashout>): Promise<Cashout> {
    const user = await this.userService.findOne({ uid: cashoutData.userId });
    const newCashout = this.cashoutRepository.create({ ...cashoutData, user: user });
    await this.cashoutRepository.save(newCashout);
    this.notificationsGateway.sendCashoutNotification({
      id: newCashout.id.toString(),
      amount: newCashout.amount,
      method: newCashout.method,
      completedAt: newCashout.completedAt,
      name: user.name,
      avatarUrl: user.avatarUrl,
    });
    return newCashout;
  }
}
