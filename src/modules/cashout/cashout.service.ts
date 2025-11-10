import { randomUUID } from 'crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import * as paypal from 'paypal-rest-sdk';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, EntityManager, Repository } from 'typeorm';
import axios from 'axios';
import { Request } from 'express';
import { UserService } from '@/modules/user/user.service';
import { NotificationsGateway } from '@/notification/gateways/notification.gateway';
import { BalanceTransactionService } from '../balanceTransaction/balanceTransaction.service';
import { BalanceChangeReasonEnum, BalanceChangeTypeEnum } from '../balanceTransaction/types/balanceTransaction.type';
import { ReloadlyService } from '../gift-card/providers/reloadly.service';
import { GiftCardService } from '../gift-card/gift-card.service';
import { EmailService } from '../email/email.service';
import { GiftCard } from '../gift-card/entities/gift-card.entity';
import { Cashout } from './entities/cashout.entity';
import { CashoutWithUser } from './types/cashout.type';
import { PayPalCreatePayoutResponse } from './dtos/cashout.dto';

@Injectable()
export class CashoutService {
  private client: paypal.core.PayPalHttpClient;
  constructor(
    @InjectRepository(Cashout, 'postgres')
    private readonly cashoutRepository: Repository<Cashout>,
    private readonly userService: UserService,
    private readonly notificationsGateway: NotificationsGateway,
    private readonly balanceTransactionService: BalanceTransactionService,
    private readonly reloadlyService: ReloadlyService,
    private readonly giftCardService: GiftCardService,
    private readonly emailService: EmailService,
  ) {
    paypal.configure({
      mode: 'sandbox',
      client_id: process.env.PAYPAL_CLIENT_ID,
      client_secret: process.env.PAYPAL_CLIENT_SECRET,
    });
  }

  async findAll(limit: number, offset: number): Promise<CashoutWithUser[]> {
    const cashouts = await this.cashoutRepository
      .createQueryBuilder('cashout')
      .leftJoin('cashout.user', 'user')
      .select([
        'cashout.id',
        'cashout.amount',
        'cashout.method',
        'cashout.completedAt',
        'user.name',
        'user.avatarUrl',
      ])
      .orderBy('cashout.completedAt', 'DESC')
      .skip(offset)
      .take(limit)
      .getRawMany();

    return cashouts.map(cashout => ({
      id: cashout.cashout_id,
      amount: parseFloat(cashout.cashout_amount),
      method: cashout.cashout_method,
      completedAt: new Date(cashout.cashout_completedAt),
      name: cashout.user_name,
      avatarUrl: cashout.user_avatarUrl || '',
    }));
  }

  async findAllByUserUID(uid: string): Promise<Cashout[]> {
    return await this.cashoutRepository.find({
      where: {
        user: { uid },
      },
      order: {
        completedAt: 'DESC',
      },
      relations: ['user'],
    });
  }

  async findAllWithFilters(filters: Partial<Cashout>, manager?: EntityManager): Promise<Cashout> {
    const repo = manager ? manager.getRepository(Cashout) : this.cashoutRepository;
    return await repo.findOne({
      where: filters,
      relations: ['user'],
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
    const totalAmount = cashouts.reduce((sum, cashout) => sum + Number(cashout.amount), 0);
    return totalAmount;
  }

  async getAverageTimeToFirstCashout(): Promise<number> {
    const result = await this.cashoutRepository.query(`
      WITH first_cashouts AS (
        SELECT 
          c."userId",
          MIN(c."completedAt") as first_cashout_date,
          u."createdAt" as registration_date
        FROM cashouts c
        INNER JOIN users u ON c."userId" = u.uid
        WHERE c."completedAt" IS NOT NULL 
          AND u."createdAt" IS NOT NULL
        GROUP BY c."userId", u."createdAt"
      ),
      time_diffs AS (
        SELECT 
          EXTRACT(EPOCH FROM (first_cashout_date - registration_date)) as time_diff_seconds
        FROM first_cashouts
        WHERE first_cashout_date > registration_date
        LIMIT 10
      )
      SELECT AVG(time_diff_seconds) as avg_time
      FROM time_diffs
    `);
    const avgTimeInSeconds = result[0]?.avg_time || 0;
    return avgTimeInSeconds * 1000;
  }

  async create(uid: string, cashoutData: Partial<Cashout>, manager?: EntityManager): Promise<Cashout> {
    const repo = manager ? manager.getRepository(Cashout) : this.cashoutRepository;
    const user = await this.userService.findOne(uid);
    const newCashout = repo.create({
      ...cashoutData,
      userId: user.uid,
      user: user,
    });
    await repo.save(newCashout);

    this.notificationsGateway.sendCashoutNotification({
      id: newCashout.id,
      amount: newCashout.amount,
      method: newCashout.method,
      completedAt: newCashout.completedAt,
      name: user.name,
      avatarUrl: user.avatarUrl,
    });
    return newCashout;
  }

  async update(id: string, updateData: Partial<Cashout>, manager?: EntityManager): Promise<Cashout> {
    const repo = manager ? manager.getRepository(Cashout) : this.cashoutRepository;
    const cashout = await repo.findOne({
      where: { id },
      relations: ['user'],
    });
    if (!cashout) {
      throw new NotFoundException(`Cashout with id ${id} not found`);
    }
    await repo.update(id, updateData);
    return repo.findOne({
      where: { id },
      relations: ['user'],
    });
  }

  async sendPayoutByPayPal(
    email: string, amount: number, uid: string, manager?: EntityManager,
  ): Promise<PayPalCreatePayoutResponse> {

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

    await this.userService.checkBalance(uid, amount, manager);
    const result = await new Promise<PayPalCreatePayoutResponse>((resolve, reject) => {
      paypal.payout.create(payout, (error, result) => {
        if (error) {
          return reject(error);
        }
        return resolve(result);
      });
    });
    await this.userService.decreaseBalance(uid, amount, manager);
    await this.balanceTransactionService.createTransaction({
      userUid: uid,
      amount,
      type: BalanceChangeTypeEnum.Debit,
      reason: BalanceChangeReasonEnum.Cashout,
    }, manager);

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

  async purchaseGiftCard(
    brandName: string,
    amount: number,
    uid: string,
    countryCode?: string,
    exchangeRate?: number,
    currencyCode?: string,
    manager?: EntityManager,
  ): Promise<{ cashout: Cashout, transactionId: string }> {
    const amountInUSD = Number((amount / 1000 / exchangeRate).toFixed(2)) * 1000;
    await this.userService.checkBalance(uid, amountInUSD, manager);

    const products = await this.reloadlyService.findBrandByName(brandName, countryCode);
    if (!products || products.length === 0) {
      throw new NotFoundException(`No gift card found for brand: ${brandName}`);
    }

    const product = this.reloadlyService.pickBestProduct(products, currencyCode, amount / 1000);
    if (!product) {
      throw new NotFoundException(`No suitable product found for brand: ${brandName} with amount: ${amount}`);
    }

    const user = await this.userService.findOne(uid);
    const orderResult = await this.reloadlyService.orderGiftCardViaProductsEndpoint(
      product.productId,
      uid,
      amount / 1000,
      user.email,
      user.name,
    );

    const transactionId = orderResult.transactionId;
    if (!transactionId) {
      throw new NotFoundException('Transaction ID not found in order result');
    }

    await this.userService.decreaseBalance(uid, amountInUSD, manager);
    await this.balanceTransactionService.createTransaction({
      userUid: uid,
      amount: amountInUSD,
      type: BalanceChangeTypeEnum.Debit,
      reason: BalanceChangeReasonEnum.Cashout,
    }, manager);

    const cashout = await this.create(uid, {
      amount: amountInUSD,
      method: `gift-card-${brandName}`,
      status: 'pending',
      email: user.email,
      completedAt: new Date(),
      transactionId: String(transactionId),
    }, manager);

    await this.giftCardService.create({
      userUid: user.uid,
      brandName,
      amount: amount / 1000,
      cardNumber: null,
      pin: null,
      transactionId,
    }, manager);

    return {
      cashout,
      transactionId,
    };
  }

  async getGiftCardCodes(transactionId: string, uid: string,
    amount: number, currencyCode: string,
    manager?: EntityManager): Promise<GiftCard> {
    const cashout = await this.findAllWithFilters({ transactionId: String(transactionId) }, manager);
    if (!cashout) {
      throw new NotFoundException(`Cashout with transaction ID ${transactionId} not found`);
    }
    const cards = await this.reloadlyService.getGiftCardCodes(transactionId);

    if (cards && cards.length > 0) {
      await this.update(cashout.id, {
        status: 'completed',
        completedAt: new Date(),
      }, manager);

      const giftCards = await this.giftCardService.findOneWithFilters({ transactionId }, manager);
      if (giftCards) {
        const firstCard = cards[0];
        await this.giftCardService.update(giftCards.id, {
          cardNumber: firstCard.cardNumber,
          pin: firstCard.pinCode,
        }, manager);

        try {
          await this.emailService.sendGiftCardEmail(
            cashout.email,
            cashout.method.replace('gift-card-', ''),
            Number(amount / 1000),
            firstCard.cardNumber,
            firstCard.pinCode,
            cashout.user?.name || cashout.email,
            currencyCode,
          );
        } catch (err) {
          console.error('Failed to send gift card email:', err);
        }
      }
    }

    return this.giftCardService.findOneWithFilters({ transactionId }, manager);
  }

  async getExchangeRate(currencyCode: string): Promise<number> {
    const fxRes = await axios.get(`${process.env.EXCHANGE_RATE_API_URL}/${currencyCode}`);
    return fxRes.data.conversion_rate;
  }
}