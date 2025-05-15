import { Body, Controller, Get, Post, Query, Redirect, Req, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { QueryDto } from '../review/dtos/Query.dto';
import { CashoutService } from './cashout.service';
import { CashoutWithUser } from './types/cashout.type';
import { FirebaseAuthGuard, ReqWithUser } from '../auth/guards/firebase-auth.guard';
import { UserService } from '../user/user.service';

@Controller('cashouts')
export class CashoutController {
  constructor(
    private readonly cashoutService: CashoutService,
    private readonly userService: UserService,
  ) { }

  @Get()
  @UsePipes(new ValidationPipe({ transform: true }))
  async getCashouts(@Query() query: QueryDto): Promise<CashoutWithUser[]> {
    const { limit, offset } = query;
    return await this.cashoutService.findAll(limit, offset);
  }

  @Post('/paypal')
  // @UseGuards(FirebaseAuthGuard)
  async withdrawByPaypal(@Req() req: ReqWithUser, @Body() body: { amount: number, email: string }): Promise<{ success: boolean }> {
    // const { uid } = req.user;
    // const { amount, email } = body
    // await this.userService.changeBalance(uid, amount);
    const payout = await this.cashoutService.sendPayoutByPayPal('sb-emzda42054792@personal.example.com', 10);
    console.log(payout);
    // await this.cashoutService.create({
    //   userId: uid,
    //   amount: amount,
    //   method: 'paypal',
    //   completedAt: new Date(),
    // });
    return { success: true };
  }
}
