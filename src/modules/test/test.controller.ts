import { Controller, Post } from '@nestjs/common';
import { UserService } from '@/modules/user/user.service';
import { RequestsLogsService } from '@/modules/requestsLogs/requestsLogs.service';
import { ReferralService } from '../referral/referral.service';
import { ReviewService } from '../review/review.service';
import { BalanceTransactionService } from '../balanceTransaction/balanceTransaction.service';
import { CashoutService } from '../cashout/cashout.service';

@Controller('test')
export class TestController {
  private uid = 'Tx8zklDNESSRSlH1aF8s5I4ykKm1';
  private cashoutTestUid = 'RbLA5Bzs76aGK9XwyhF2j3qm7Y83';

  //requests_logs
  private ip = '192.168.0.1';
  private interval_log = 50_000;

  constructor(
    private readonly userService: UserService,
    private readonly requestsLogsService: RequestsLogsService,
    private readonly referralService: ReferralService,
    private readonly reviewService: ReviewService,
    private readonly balanceTransactionService: BalanceTransactionService,
    private readonly cashoutService: CashoutService,
  ) { }

  private referrerUid = 'user_referrer_001';
  private referredUid = 'user_referred_002';

  //balance_trans
  private readonly testCreateTransactionData = {
    userUid: this.uid,
    amount: 123,
    type: 'debit' as const,
    reason: 'affiliates_claim',
  };

  @Post('increase-balance')
  async testIncreaseBalance() {
    return await this.userService.increaseBalance(this.uid, 100);
  }

  @Post('decrease-balance')
  async testDecreaseBalance() {
    return await this.userService.decreaseBalance(this.uid, 100);
  }

  // === RequestsLogsService тесты ===

  @Post('delete-old-logs')
  async testDeleteOldLogs() {
    await this.requestsLogsService.deleteOldLogs();
    return { message: 'Old logs deleted' };
  }

  @Post('add-log')
  async testAddLog() {
    const log = await this.requestsLogsService.addLog(this.ip);
    return { message: 'Log added', log };
  }

  @Post('find-log')
  async testFindLog() {
    const log = await this.requestsLogsService.findByIp(this.ip);
    return log ? { found: true, log } : { found: false };
  }

  @Post('check-rate-limit')
  async testCheckRateLimit() {
    const allowed = await this.requestsLogsService.checkRequestRateLimit(this.ip, this.interval_log);
    return {
      allowed,
      message: allowed ? 'Request allowed' : 'Rate limit exceeded',
    };
  }

  // === ReferralService тесты ===

  @Post('create-referral')
  async testCreateReferral() {
    const referral = await this.referralService.createReferral(this.referrerUid, this.referredUid);
    return { message: 'Referral created', referral };
  }

  @Post('find-referral-by-referred')
  async testFindByReferredUser() {
    const referral = await this.referralService.findByReferredUserUid(this.referredUid);
    return referral ? { found: true, referral } : { found: false };
  }

  @Post('find-all-referrals-by-referrer')
  async testFindAllByReferrer() {
    const referrals = await this.referralService.findAllByReferrerUserUid(this.referrerUid);
    return { count: referrals?.length || 0, referrals };
  }

  @Post('count-referrals')
  async testCountReferrals() {
    const count = await this.referralService.getCountReferredUsers(this.referrerUid);
    return { referrerUid: this.referrerUid, count };
  }

  // === ReviewService тест ===

  @Post('get-reviews')
  async testGetReviews() {
    const limit = 10;
    const offset = 0;
    const result = await this.reviewService.findAll(limit, offset);
    return {
      message: 'Fetched reviews',
      total: result.total,
      reviews: result.data,
    };
  }

  // === BalanceTransactionService ===

  @Post('balance/get-total-earned')
  async testGetTotalEarned() {
    const total = await this.balanceTransactionService.getTotalEarnedByUserUid(this.uid);
    return { total };
  }

  @Post('balance/get-total-earned-30-days')
  async testGetTotalEarned30DaysAgo() {
    const total = await this.balanceTransactionService.getTotalEarnedByUserUidThirtyDaysAgo(this.uid);
    return { total };
  }

  @Post('balance/get-last-affiliate-claim')
  async testLastAffiliateClaimDate() {
    const lastClaimDate = await this.balanceTransactionService.findLastAffiliateClaimDate(this.uid);
    return { lastClaimDate };
  }

  @Post('balance/get-top-referral-claims')
  async testTopReferralClaims() {
    const claims = await this.balanceTransactionService.getTotalAffiliateClaimsByUserWithLimit();
    return { claims };
  }

  @Post('balance/get-my-referral-claims')
  async testMyReferralClaims() {
    const total = await this.balanceTransactionService.calculateReferralClaims(this.uid);
    return { total };
  }

  @Post('balance/find-transaction')
  async findTransaction() {
    return this.balanceTransactionService.findTransactionByUserUid(this.uid);
  }

  @Post('balance/create-transaction')
  async createTransaction() {
    return this.balanceTransactionService.createTransaction(this.testCreateTransactionData);
  }

  // === CashoutService тесты ===

  @Post('create-test-cashouts')
  async testCreateCashouts() {
    const cashouts = [];

    // Создаем первый cashout
    const cashout1 = await this.cashoutService.create(this.cashoutTestUid, {
      amount: 50,
      method: 'paypal',
      email: 'test1@example.com',
      status: 'completed',
      transactionId: 'TXN_' + Date.now() + '_1',
      completedAt: new Date(),
    });
    cashouts.push(cashout1);

    // Создаем второй cashout
    const cashout2 = await this.cashoutService.create(this.cashoutTestUid, {
      amount: 75,
      method: 'paypal',
      email: 'test2@example.com',
      status: 'pending',
      transactionId: 'TXN_' + Date.now() + '_2',
      completedAt: new Date(),
    });
    cashouts.push(cashout2);

    return {
      message: 'Test cashouts created successfully',
      userUid: this.cashoutTestUid,
      count: cashouts.length,
      cashouts: cashouts.map(c => ({
        id: c.id,
        amount: c.amount,
        method: c.method,
        status: c.status,
        transactionId: c.transactionId,
      })),
    };
  }
}