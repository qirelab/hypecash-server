import { randomUUID } from 'crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import * as paypal from 'paypal-rest-sdk';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, MongoRepository } from 'typeorm';
import { ObjectId } from 'mongodb';
import axios from 'axios';
import { Request } from 'express';
import { UserService } from '@/modules/user/user.service';
import { NotificationsGateway } from '@/notification/gateways/notification.gateway';
import { BalanceTransactionService } from '../balanceTransaction/balanceTransaction.service';
import { Cashout } from './entities/cashout.entity';
import { CashoutWithUser } from './types/cashout.type';
import { PayPalCreatePayoutResponse } from './dtos/cashout.dto';

interface AggregationResult {
  _id: null;
  avgTime?: number;
  count?: number;
}

@Injectable()
export class CashoutService {
  private client: paypal.core.PayPalHttpClient;
  constructor(
    @InjectRepository(Cashout, 'mongo')
    private readonly cashoutRepository: MongoRepository<Cashout>,
    private readonly userService: UserService,
    private readonly notificationsGateway: NotificationsGateway,
    private readonly balanceTransactionService: BalanceTransactionService,
  ) {
    paypal.configure({
      mode: 'sandbox',
      client_id: process.env.PAYPAL_CLIENT_ID,
      client_secret: process.env.PAYPAL_CLIENT_SECRET,
    });
  }

  async findAll(limit: number, offset: number): Promise<CashoutWithUser[]> {
    const cashouts = await this.cashoutRepository.find({
      skip: offset,
      take: limit,
      order: { completedAt: 'DESC' },
    });

    return cashouts.map(cashout => ({
      id: cashout._id.toString(),
      amount: cashout.amount,
      method: cashout.method,
      completedAt: new Date(cashout.completedAt),
      name: cashout.user!.name,
      avatarUrl: cashout.user!.avatarUrl || '',
    }));
  }

  async findAllByUserUID(uid: string): Promise<Cashout[]> {
    return await this.cashoutRepository.find({
      where: {
        'user.uid': uid,
      },
      order: {
        completedAt: 'DESC',
      },
    });
  }

  async findAllWithFilters(filters: Partial<Cashout>): Promise<Cashout> {
    return await this.cashoutRepository.findOne({
      where: filters,
    });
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

  async create(uid: string, cashoutData: Partial<Cashout>): Promise<Cashout> {
    const user = await this.userService.findOne(uid);
    const newCashout = this.cashoutRepository.create({ ...cashoutData, user: user });
    await this.cashoutRepository.save(newCashout);
    this.notificationsGateway.sendCashoutNotification({
      id: newCashout._id.toString(),
      amount: newCashout.amount,
      method: newCashout.method,
      completedAt: newCashout.completedAt,
      name: user.name,
      avatarUrl: user.avatarUrl,
    });
    return newCashout;
  }

  async update(id: ObjectId, updateData: Partial<Cashout>): Promise<Cashout> {
    const cashout = await this.cashoutRepository.findOne({ where: { _id: id } });
    if (!cashout) {
      throw new NotFoundException(`Cashout with id ${id} not found`);
    }
    await this.cashoutRepository.update(id, updateData);
    return this.cashoutRepository.findOne({ where: { _id: id } });
  }

  async sendPayoutByPayPal(email: string, amount: number, uid: string): Promise<PayPalCreatePayoutResponse> {
    const sender_batch_id = `batch-${randomUUID()}`;
    const payout = {
      sender_batch_header: {
        sender_batch_id,
        email_subject: 'You have a payout!',
        email_message: 'You have received a payout from HypeCash!',
      },
      items: [
        {
          recipient_type: 'EMAIL',
          amount: {
            value: (amount / 1000 * 0.9).toFixed(2),
            currency: 'USD',
          },
          note: 'Thanks for using our service!',
          sender_item_id: `item-${randomUUID()}`,
          receiver: email,
        },
      ],
    };

    await this.userService.checkBalance(uid, amount);
    const result = await new Promise<PayPalCreatePayoutResponse>((resolve, reject) => {
      paypal.payout.create(payout, (error, result) => {
        if (error) {
          return reject(error);
        }
        return resolve(result);
      });
    });
    await this.userService.decreaseBalance(uid, amount);
    await this.balanceTransactionService.createTransaction({
      userUid: uid,
      amount,
      type: 'debit',
      reason: 'cashout',
    });

    return result;
  }

  async generatePaypalAccessToken(): Promise<string> {
    const response = await axios({
      url: process.env.PAYPAL_BASE_URL + '/v1/oauth2/token',
      method: 'post',
      data: 'grant_type=client_credentials',
      auth: {
        username: process.env.PAYPAL_CLIENT_ID,
        password: process.env.PAYPAL_CLIENT_SECRET,
      },
    });

    return response.data.access_token;
  }


  async validateWebhook(req: Request): Promise<boolean> {
    const accessToken = await this.generatePaypalAccessToken();
    const payload = {
      transmission_id: req.headers['paypal-transmission-id'],
      transmission_time: req.headers['paypal-transmission-time'],
      cert_url: req.headers['paypal-cert-url'],
      auth_algo: req.headers['paypal-auth-algo'],
      transmission_sig: req.headers['paypal-transmission-sig'],
      webhook_id: process.env.PAYPAL_WEBHOOK_ID,
      webhook_event: req.body,
    };
    try {
      const response = await axios.post(
        process.env.PAYPAL_BASE_URL + '/v1/notifications/verify-webhook-signature',
        payload,
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
        },
      );
      return response.data.verification_status === 'SUCCESS';
    } catch (error) {
      console.error('Webhook verification failed:', error?.response?.data || error);
      return false;
    }
  }
}
