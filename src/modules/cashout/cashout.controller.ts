import { Body, Controller, Get, Post, Query, Req, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { Request } from 'express';
import { QueryDto } from '../review/dtos/Query.dto';
import { FirebaseAuthGuard, ReqWithUser } from '../auth/guards/firebase-auth.guard';
import { UserService } from '../user/user.service';
import { BalanceTransactionService } from '../balanceTransaction/balanceTransaction.service';
import { CashoutService } from './cashout.service';
import { CashoutWithUser } from './types/cashout.type';
import { PayPalPayoutsItemResource, PayPalWebhookBase } from './dtos/cashout.dto';

@Controller('cashouts')
export class CashoutController {
  constructor(
    private readonly cashoutService: CashoutService,
    private readonly userService: UserService,
    private readonly balanceTransactionService: BalanceTransactionService,
  ) { }

  @Get()
  @UsePipes(new ValidationPipe({ transform: true }))
  async getCashouts(@Query() query: QueryDto): Promise<CashoutWithUser[]> {
    const { limit, offset } = query;
    return await this.cashoutService.findAll(limit, offset);
  }

  @Post('/paypal')
  @UseGuards(FirebaseAuthGuard)
  async withdrawByPaypal(
    @Req() req: ReqWithUser,
    @Body() body: { amount: number, email: string },
  ): Promise<{ success: boolean }> {
    const { uid } = req.user;
    const { amount, email } = body;
    await this.userService.decreaseBalance(uid, amount);
    await this.balanceTransactionService.createTransaction({ userUid: uid, amount, type: 'credit', reason: 'cashout' });
    const { batch_header: { payout_batch_id, batch_status } } = await this.cashoutService.sendPayoutByPayPal(email, amount);
    await this.cashoutService.create(uid, {
      amount: amount,
      method: 'paypal',
      transactionId: payout_batch_id,
      status: batch_status.toLocaleLowerCase(),
      email: email,
      completedAt: new Date(),
    });
    return { success: true };
  }

  @Post('/paypal/webhook')
  async handleWebhookPaypal(@Req() req: Request, @Body() body: PayPalWebhookBase<PayPalPayoutsItemResource>) {
    const validation = await this.cashoutService.validateWebhook(req);
    if (validation) {
      const { resource: { transaction_status, payout_batch_id } } = body;
      const { _id, amount, user: { uid } } = await this.cashoutService.findAllWithFilters({ transactionId: payout_batch_id });
      if (['SUCCESS', 'UNCLAIMED', 'ONHOLD'].includes(transaction_status)) {
        await this.cashoutService.update(_id, { status: transaction_status.toLowerCase(), completedAt: new Date() });
      } else if (['FAILED', 'RETURNED', 'BLOCKED', 'REFUNDED', 'DENIED', 'CANCELED'].includes(transaction_status)) {
        await this.userService.increaseBalance(uid, amount);
        await this.balanceTransactionService.createTransaction({
          userUid: uid,
          amount: amount,
          type: 'debit',
          reason: `cashout ${transaction_status.toLocaleLowerCase()}`,
        });
        await this.cashoutService.update(_id, { status: transaction_status.toLowerCase(), completedAt: new Date() });
      }
    }
  }
}
