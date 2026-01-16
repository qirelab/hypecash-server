import { Body, Controller, Get, Post, Query, Req, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { Request } from 'express';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { DataSource } from 'typeorm';
import { InjectDataSource } from '@nestjs/typeorm';
import { RealIP } from 'nestjs-real-ip';
import * as geoip from 'geoip-lite';
import { QueryDto } from '../review/dtos/Query.dto';
import { FirebaseAuthGuard, ReqWithUser } from '../auth/guards/firebase-auth.guard';
import { UserService } from '../user/user.service';
import { BalanceTransactionService } from '../balanceTransaction/balanceTransaction.service';
import { BalanceChangeReasonEnum, BalanceChangeTypeEnum } from '../balanceTransaction/types/balanceTransaction.type';
import { GiftCard } from '../gift-card/entities/gift-card.entity';
import { CashoutService } from './cashout.service';
import { CashoutWithUser } from './types/cashout.type';
import { PayPalPayoutsItemResource, PayPalWebhookBase } from './dtos/cashout.dto';
import { PaypalWithdrawDto } from './dtos/paypal.dto';
import { GiftCardPurchaseDto } from './dtos/gift-card.dto';

@ApiTags('Cashouts')
@Controller('cashouts')
export class CashoutController {
  constructor(
    @InjectDataSource('postgres')
    private dataSource: DataSource,
    private readonly cashoutService: CashoutService,
    private readonly userService: UserService,
    private readonly balanceTransactionService: BalanceTransactionService,
  ) { }

  @Get()
  @UsePipes(new ValidationPipe({ transform: true }))
  @ApiOperation({ summary: 'Get all cashouts' })
  @ApiResponse({
    status: 200,
    description: 'List of cashouts with user data',
    type: [CashoutWithUser],
  })
  async getCashouts(@Query() query: QueryDto): Promise<CashoutWithUser[]> {
    const { limit, offset } = query;
    return await this.cashoutService.findAll(limit, offset);
  }

  @Post('/paypal')
  @UseGuards(FirebaseAuthGuard)
  @ApiOperation({ summary: 'Withdraw funds via PayPal' })
  @ApiResponse({
    status: 200,
    description: 'Successful PayPal withdrawal request',
    schema: {
      example: { success: true },
    },
  })
  async withdrawByPaypal(
    @Req() req: ReqWithUser,
    @Body() body: PaypalWithdrawDto,
  ): Promise<{ success: boolean }> {
    const { uid } = req.user;
    const { amount, emailCashout } = body;
    return await this.dataSource.manager.transaction(async (manager) => {
      const {
        batch_header: { payout_batch_id, batch_status },
      } = await this.cashoutService.sendPayoutByPayPal(emailCashout, amount, uid, manager);
      await this.cashoutService.create(uid, {
        amount,
        method: 'paypal',
        transactionId: payout_batch_id,
        status: batch_status.toLowerCase(),
        email: emailCashout,
        completedAt: new Date(),
      }, manager);
      return { success: true };
    });
  }

  @Post('/paypal/webhook')
  @ApiOperation({ summary: 'Handle PayPal webhook' })
  @ApiResponse({
    status: 200,
    description: 'Webhook received and processed',
  })
  async handleWebhookPaypal(
    @Req() req: Request,
    @Body() body: PayPalWebhookBase<PayPalPayoutsItemResource>,
  ) {
    const validation = await this.cashoutService.validateWebhook(req);
    if (validation) {
      const {
        resource: { transaction_status, payout_batch_id },
      } = body;
      const {
        id,
        amount,
        user: { uid },
      } = await this.cashoutService.findAllWithFilters({ transactionId: payout_batch_id });
      await this.dataSource.manager.transaction(async (manager) => {
        if (['SUCCESS', 'UNCLAIMED', 'ONHOLD'].includes(transaction_status)) {
          await this.cashoutService.update(id, {
            status: transaction_status.toLowerCase(),
            completedAt: new Date(),
          }, manager);
        } else if (
          ['FAILED', 'RETURNED', 'BLOCKED', 'REFUNDED', 'DENIED', 'CANCELED'].includes(transaction_status)
        ) {
          await this.userService.increaseBalance(uid, amount, manager);
          await this.balanceTransactionService.createTransaction({
            userUid: uid,
            amount,
            type: BalanceChangeTypeEnum.Credit,
            reason: BalanceChangeReasonEnum.Other,
            reasonCustom: `cashout ${transaction_status.toLowerCase()}`,
          }, manager);
          await this.cashoutService.update(id, {
            status: transaction_status.toLowerCase(),
            completedAt: new Date(),
          }, manager);
        }
      });
    }
  }

  @Post('/gift-card')
  @UseGuards(FirebaseAuthGuard)
  @ApiOperation({ summary: 'Purchase gift card' })
  @ApiResponse({
    status: 200,
    description: 'Gift card purchased successfully',
  })
  async purchaseGiftCard(
    @Req() req: ReqWithUser,
    @Body() body: GiftCardPurchaseDto,
    @RealIP() ip: string,
  ): Promise<GiftCard> {
    const { uid } = req.user;
    const { brandName, amount, amountInCurrency, exchangeRate, currencyCode } = body;
    const countryCode = geoip.lookup(ip)?.country || 'DE';
    return await this.dataSource.manager.transaction(async (manager) => {
      const { transactionId } = await this.cashoutService.purchaseGiftCard(
        brandName, amount, amountInCurrency, uid, countryCode,
        exchangeRate, currencyCode,
        manager);
      return await this.cashoutService.getGiftCardCodes(transactionId, uid, amountInCurrency, currencyCode, manager);
    });
  }
}
