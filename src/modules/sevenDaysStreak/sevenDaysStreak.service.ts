import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { sevenDaysRewardsMap } from '@/utils/utils';
import { NotificationsGateway } from '@/notification/gateways/notification.gateway';
import { BalanceTransactionService } from '../balanceTransaction/balanceTransaction.service';
import { BalanceChangeReasonEnum, BalanceChangeTypeEnum } from '../balanceTransaction/types/balanceTransaction.type';
import { UserService } from '../user/user.service';
import { SevenDaysStreak } from './entities/sevenDaysStreak.entity';
import { SevenDaysStreakProgressDto } from './dtos/SevenDaysStreakProgress.dto';

const DAILY_MINIMUM_EARN = 1000;

@Injectable()
export class SevenDaysStreakService {
  constructor(
    @InjectRepository(SevenDaysStreak, 'postgres')
    private readonly streakRepository: Repository<SevenDaysStreak>,
    private readonly balanceTransactionService: BalanceTransactionService,
    private readonly userService: UserService,
    private readonly notificationGateway: NotificationsGateway,
    @InjectDataSource('postgres')
    private dataSource: DataSource,
  ) { }

  private startOfDay(date: Date): Date {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  private startOfYesterday(date: Date): Date {
    const s = this.startOfDay(date);
    s.setDate(s.getDate() - 1);
    return s;
  }

  async createProgress(userUid: string, manager?: EntityManager): Promise<SevenDaysStreak> {
    const streakRepo = manager ? manager.getRepository(SevenDaysStreak) : this.streakRepository;
    const existing = await streakRepo.findOne({ where: { userUid } });
    if (existing) {
      throw new BadRequestException('Progress already exists');
    }

    const progress = streakRepo.create({
      userUid,
      day: 1,
      balance: 0,
    });

    return await streakRepo.save(progress);
  }

  async resetProgress(userUid: string, manager?: EntityManager): Promise<SevenDaysStreak> {
    const streakRepo = manager ? manager.getRepository(SevenDaysStreak) : this.streakRepository;
    const progress = await streakRepo.findOne({ where: { userUid } });
    if (!progress) throw new NotFoundException('Progress not found');

    progress.day = 1;
    progress.balance = 0;
    progress.lastCompletedAt = null;
    progress.lastCheckedAt = new Date();

    return streakRepo.save(progress);
  }

  async resetIfExpired(userUid: string, manager?: EntityManager): Promise<SevenDaysStreak> {
    const streakRepo = manager ? manager.getRepository(SevenDaysStreak) : this.streakRepository;
    const progress = await streakRepo.findOne({ where: { userUid } });

    const now = new Date();
    const startYesterday = this.startOfYesterday(now);
    const { lastCompletedAt } = progress;

    if (!lastCompletedAt && progress.day === 1) {
      return progress;
    }

    if (!lastCompletedAt || lastCompletedAt < startYesterday) {
      return await this.resetProgress(userUid, manager);
    }

    return progress;
  }

  async checkAndMarkCompleted(userUid: string, manager?: EntityManager): Promise<SevenDaysStreakProgressDto> {
    const execute = async (manager: EntityManager) => {
      const streakRepo = manager.getRepository(SevenDaysStreak);
      let progress = await streakRepo.findOne({ where: { userUid }, lock: { mode: 'pessimistic_write' } });
      if (!progress) {
        progress = await this.createProgress(userUid, manager);
      }

      const now = new Date();
      const startDay = this.startOfDay(now);
      progress = await this.resetIfExpired(userUid, manager);

      if (progress.lastCompletedAt && progress.lastCompletedAt >= startDay) {
        progress.lastCheckedAt = now;
        progress = await streakRepo.save(progress);
        return { ...progress, earnedToday: DAILY_MINIMUM_EARN };
      }

      if (progress.lastCompletedAt && progress.lastCompletedAt < startDay && progress.lastCheckedAt < startDay) {
        if (progress.day !== 7) progress.day += 1;
        else progress = await this.resetProgress(userUid, manager);
      }

      const earnedToday = await this.balanceTransactionService.getTotalEarnedByUserUidBetweenDates({
        userUid, startDate: startDay, manager,
        reasons: [BalanceChangeReasonEnum.TaskCompleted, BalanceChangeReasonEnum.TaskReconciled],
      });
      progress.lastCheckedAt = now;

      if (earnedToday < DAILY_MINIMUM_EARN) {
        progress = await streakRepo.save(progress);
        return { ...progress, earnedToday };
      }

      const reward = sevenDaysRewardsMap[progress.day];
      if (!reward.isGift) {
        progress.balance += reward.reward;
      } else { //TO DO: add random reward logic
        progress.balance += Math.floor(Math.random() * reward.reward);
      }

      progress.lastCompletedAt = now;

      progress = await streakRepo.save(progress);
      return { ...progress, earnedToday: DAILY_MINIMUM_EARN };
    };

    if (manager) {
      return await execute(manager);
    }

    return await this.dataSource.manager.transaction(execute);
  }

  async handleClaimMoney(userUid: string): Promise<number> {
    return await this.dataSource.manager.transaction(async (manager) => {
      const streakRepo = manager.getRepository(SevenDaysStreak);
      const progress = await streakRepo.findOne({ where: { userUid }, lock: { mode: 'pessimistic_write' } });

      if (!progress) throw new NotFoundException('Progress not found');
      const { balance: claimedAmount } = progress;

      if (claimedAmount <= 0) {
        throw new BadRequestException('Claimed amount must be greater than zero.');
      }

      const balanceChanged = await this.userService.increaseBalance(userUid, claimedAmount, manager);
      if (balanceChanged) {
        await this.balanceTransactionService.createTransaction({
          userUid,
          amount: claimedAmount,
          type: BalanceChangeTypeEnum.Credit,
          reason: BalanceChangeReasonEnum.SevenDaysStreak,
          reasonCustom: 'Seven Days Streak',
        }, manager);

        await streakRepo.save({ ...progress, balance: 0 });

        this.notificationGateway.sendUpdateBalance(userUid, balanceChanged);

        return claimedAmount;
      }
      return 0;
    });
  }

  // only for test, must be deleted
  async forceNextDay(userUid: string): Promise<SevenDaysStreak> {
    const streakRepo = this.streakRepository;
    const progress = await streakRepo.findOne({ where: { userUid } });
    if (!progress) throw new NotFoundException('Progress not found');

    const now = new Date();
    const startYesterday = this.startOfYesterday(now);
    const startDay = this.startOfDay(now);
    const startYesterdayPlus1h = new Date(startYesterday.getTime() + 60 * 60 * 1000);
    const reward = sevenDaysRewardsMap[progress.day];

    if (!progress.lastCompletedAt || progress.lastCompletedAt < startDay) {
      if (!reward.isGift) {
        progress.balance += reward.reward;
      } else {
        progress.balance += Math.floor(Math.random() * reward.reward);
      }
    }
    progress.lastCompletedAt = startYesterdayPlus1h;

    await this.balanceTransactionService.deleteTodaysEarnings(userUid);
    progress.lastCheckedAt = startYesterdayPlus1h;

    return streakRepo.save(progress);
  }
  //////////////////////////
  // only for test, must be deleted
  async complete(userUid: string): Promise<SevenDaysStreak> {
    const streakRepo = this.streakRepository;
    const progress = await streakRepo.findOne({ where: { userUid } });
    if (!progress) throw new NotFoundException('Progress not found');

    const now = new Date();
    const startDay = this.startOfDay(now);
    const reward = sevenDaysRewardsMap[progress.day];

    if (progress.lastCompletedAt && progress.lastCompletedAt > startDay) {
      throw new BadRequestException('Already completed');
    }

    if (!reward.isGift) {
      progress.balance += reward.reward;
    } else {
      progress.balance += Math.floor(Math.random() * reward.reward);
    }

    progress.lastCompletedAt = now;
    progress.lastCheckedAt = now;

    return streakRepo.save(progress);
  }
  //////////////////////
  // only for test, must be deleted
  async testReset(userUid: string): Promise<SevenDaysStreak> {
    const progress = await this.resetProgress(userUid);
    await this.balanceTransactionService.deleteTodaysEarnings(userUid);
    return progress;
  }
  ////////////////////////////
}
