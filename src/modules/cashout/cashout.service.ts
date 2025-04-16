import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, MongoRepository } from 'typeorm';
import { UserService } from '@/modules/user/user.service';
import { NotificationsGateway } from '@/notification/gateways/notification.gateway';
import { Cashout } from './entities/cashout.entity';
import { CashoutWithUser } from './types/cashout.type';

interface AggregationResult {
  _id: null;
  avgTime?: number;
  count?: number;
}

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
    const pipeline = [
      {
        $match: {
          completedAt: { $exists: true, $ne: null },
          'user.createdAt': { $exists: true, $ne: null },
        },
      },
      {
        $sort: { userId: 1, completedAt: 1 },
      },
      {
        $group: {
          _id: '$userId',
          firstCashoutDate: { $first: '$completedAt' },
          registrationDate: { $first: '$user.createdAt' },
          timeDiff: {
            $first: {
              $subtract: ['$completedAt', '$user.createdAt'],
            },
          },
        },
      },
      {
        $match: {
          timeDiff: { $gt: 0 },
        },
      },
      {
        $limit: 10,
      },
      {
        $group: {
          _id: null,
          avgTime: { $avg: '$timeDiff' },
          count: { $sum: 1 },
        },
      },
      {
        $limit: 1,
      },
    ];

    const [result] = await this.cashoutRepository.aggregate(pipeline).toArray() as unknown as AggregationResult[];
    return result?.avgTime || 0;
  }

  async create(cashoutData: Partial<Cashout>): Promise<Cashout> {
    const user = await this.userService.findOne(cashoutData.userId);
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

  async createGiftCard(): Promise<string> {
    return 'PAYPAL-' + Math.random().toString(36).substring(2, 10).toUpperCase();
  }

}
