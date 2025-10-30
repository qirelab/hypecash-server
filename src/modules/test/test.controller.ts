import { Controller, Post } from '@nestjs/common';
import { UserService } from '@/modules/user/user.service';
import { RequestsLogsService } from '@/modules/requestsLogs/requestsLogs.service';
import { ReferralService } from '../referral/referral.service';
import { ReviewService } from '../review/review.service';
import { BalanceTransactionService } from '../balanceTransaction/balanceTransaction.service';
import { OfferService } from '../offer/offer.service';
import { CashoutService } from '../cashout/cashout.service';
import { UserOfferService } from '../userOffer/userOffer.service';
import { ReferralEarningService } from '../referralEarning/referralEarning.service';
import { BalanceChangeReasonEnum, BalanceChangeTypeEnum } from '../balanceTransaction/types/balanceTransaction.type';
import { OfferStatusEnum } from '../userOffer/types/userOffer.type';
import { ReloadlyService } from '../gift-card/providers/reloadly.service';

@Controller('test')
export class TestController {
  private uid = '0JG6JXPb2KUS7e8e68GkPpBTeuz1';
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
    private readonly offerService: OfferService,
    private readonly cashoutService: CashoutService,
    private readonly userOfferService: UserOfferService,
    private readonly referralEarningService: ReferralEarningService,
    private readonly reloadlyService: ReloadlyService,
  ) { }

  private referrerUid = 'user_referrer_001';
  private referredUid = 'wRmaM2HFnpQTLmOth4vvRpGYufh2';

  //balance_trans
  private readonly testCreateTransactionData = {
    userUid: this.uid,
    amount: 123,
    type: BalanceChangeTypeEnum.Credit,
    reason: BalanceChangeReasonEnum.AffiliatesClaim,
  };

  // //offers
  // private offer = {
  //   gameId: 'test-game-id',
  //   name: 'Test Offer',
  //   price: 10,
  //   image: 'https://example.com/image.jpg',
  //   description: 'Description here11111',
  //   isAndroid: true,
  //   isIos: false,
  //   isDesktop: true,
  //   requirements: 'Do something',
  //   partner: 'PartnerName',
  //   type: 'singleplayer',
  //   popularity: 5,
  //   gameUrl: 'https://example.com/play',
  //   countries: ['US', 'UK'],
  //   status: 'active',
  //   createdAt: new Date(),
  //   updatedAt: new Date(),
  //   tasks: [
  //     {
  //       taskId: '123',
  //       price: 1000,
  //       description: 'sdadads',
  //     },
  //   ],
  // } as any;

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

  // === OfferService ===
  @Post('offer/change-status-to-expired')
  async changeStatusToExpired() {
    const gameIds = ['test-game-id', '102', '103'];
    const partner = 'PartnerName';
    return await this.offerService.changeStatusToExpiredByGameId(gameIds, partner);
  }

  @Post('offer/balance-change')
  async handleBalanceChange() {
    const mockData = {
      userUid: '0JG6JXPb2KUS7e8e68GkPpBTeuz1',
      amount: 500,
      type: BalanceChangeTypeEnum.Credit,
      reason: BalanceChangeReasonEnum.Other,
      reasonCustom: 'Test balance credit',
      relatedEntityId: 'REL-ENTITY-001',
    };

    const user = await this.userService.findOne(mockData.userUid);
    console.log(user.balance);
    await this.offerService.handleBalanceChange(mockData);
    const user2 = await this.userService.findOne(mockData.userUid);
    console.log(user2.balance);
    return true;
  }

  // @Post('offer')
  // async findOfferById() {
  //   return await this.offerService.findOfferById(this.offer.id);
  // }

  // @Post('offer/create-or-update')
  // async createOrUpdate() {
  //   return await this.offerService.createOrUpdate(this.offer);
  // }

  // @Post('offer/all') //Надо будет протестировать
  // async findAll() {
  //   const mockParams = {
  //     sort: 'popularity',
  //     offset: 0,
  //     limit: 20,
  //   } as any;
  //   const mockIp = '127.0.0.1';
  //   return await this.offerService.findAll(mockParams, mockIp);
  // }

  // @Post('offer/calculate-status')
  // async calculateStatus() {
  //   const mockTasks: TaskWithUserStatus[] = [
  //     { id: 'task-1', price: 5, description: 'Install the app', status: 'not-started' },
  //     { id: 'task-2', price: 3, description: 'Reach level 5', status: 'not-started' },
  //     { id: 'task-3', price: 2, description: 'Leave a review', status: 'not-started' },
  //   ];
  //   return this.offerService.calculateStatus(mockTasks);
  // }

  @Post('offer/fetch-from-bitlabs')
  async fetchAndSaveOffersFromBitlabsAPI() {
    return await this.offerService.fetchAndSaveOffersFromBitlabsAPI();
  }

  @Post('reloadly/get-access-token')
  async testGetAccessToken() {
    return await this.reloadlyService.getAccessToken();
  }

  @Post('reloadly/find-brand-by-name')
  async testFindBrandByName() {
    return await this.reloadlyService.findBrandByName('Amazon', 'US');
  }

  @Post('reloadly/pick-best-product')
  async testPickBestProduct() {
    return await this.reloadlyService.pickBestProduct(await this.reloadlyService.findBrandByName('Amazon', 'US'), 'USD', 10);
  }

  @Post('reloadly/order-gift-card')
  async testOrderGiftCard() {
    return await this.reloadlyService.orderGiftCardViaProductsEndpoint(5, this.uid, 10, 'test@example.com', 'Test Sender');
  }

  // @Post('calculate-popularity')
  // async calculatePopularity() {
  //   return this.offerService.calculatePopularity();
  // }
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

  // === BalanceTransactionService ===

  // @Post('user-offers/find-one')
  // async testFindOne() {
  //   return await this.userOfferService.findOne(this.uid, this.offer.id);
  // }

  // @Post('user-offers/create')
  // async testCreate() {
  //   const offer = await this.offerService.findOfferById(this.offer.id);
  //   return await this.userOfferService.create(this.uid, offer);
  // }

  @Post('user-offers/get-user-offers')
  async testGetUserOffers() {
    return this.userOfferService.getUserOffers(this.uid, 5, 0);
  }

  @Post('user-offers/get-offer-user-counts')
  async testGetOfferUserCounts() {
    return this.userOfferService.getOfferUserCounts();
  }

  @Post('user-offers/get-completed-user-offer-count')
  async testGetCompletedUserOfferCountByUserUid() {
    return this.userOfferService.getCompletedUserOfferCountByUserUid(this.uid);
  }

  @Post('user-offers/get-user-earnings-offers')
  async testGetUserEarningsOffers() {
    const status = OfferStatusEnum.Completed;
    const limit = 5;
    const offset = 0;
    return this.userOfferService.getUserEarningsOffers(this.uid, status, limit, offset);
  }

  // === ReferralEarningService тесты ===

  @Post('referral-earnings/calculate-total')
  async testCalculateReferralEarnings() {
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 30);
    const total = await this.referralEarningService.calculateReferralEarnings(this.referrerUid, fromDate);
    return { referrerUid: this.referrerUid, total };
  }

  @Post('referral-earnings/by-referrer')
  async testGetReferralEarningsByReferrer() {
    const data = await this.referralEarningService.getReferralEarningsByReferrer(this.referrerUid);
    return { referrerUid: this.referrerUid, data };
  }

  @Post('referral-earnings/chart')
  async testGetChartEarnings() {
    const data = await this.referralEarningService.getChartEarnings(this.referrerUid, 30);
    return { referrerUid: this.referrerUid, data };
  }

  @Post('referral-earnings/create')
  async testCreateReferralEarning() {
    const amount = 100;
    const type = BalanceChangeTypeEnum.Credit;
    const reasonCustom = 'Test referral earning';
    const referralEarning = await this.referralEarningService.findReferrerAndCreateReferralEarning({
      referredUserUid: this.referredUid,
      amount,
      type,
      reason: BalanceChangeReasonEnum.Other,
      reasonCustom,
    },
    );
    return { referralEarning };
  }
}