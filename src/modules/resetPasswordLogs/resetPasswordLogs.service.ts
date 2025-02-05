import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { MongoRepository } from 'typeorm';
import { ResetPasswordLogs } from './entities/resetPasswordLogs.entity';
import { APP_CONSTANTS } from '@/constants';

@Injectable()
export class ResetPasswordLogsService {
  constructor(
    @InjectRepository(ResetPasswordLogs)
    private readonly resetPasswordLogsRepository: MongoRepository<ResetPasswordLogs>,
  ) {}

  async addLog(ip: string): Promise<ResetPasswordLogs> {
    const log = this.resetPasswordLogsRepository.create({ ip, lastResetAt: new Date() });
    return await this.resetPasswordLogsRepository.save(log);
  }

  async findByIp(ip: string): Promise<ResetPasswordLogs | null> {
    return await this.resetPasswordLogsRepository.findOne({ where: { ip } });
  }

  async checkRequestRateLimit(ip: string): Promise<void> {
    const lastRequest = await this.findByIp(ip);
    const currentTime = new Date();

    if (lastRequest) {
      const timeDifference = currentTime.getTime() - lastRequest.lastResetAt.getTime();

      if (timeDifference < APP_CONSTANTS.EMAIL_REQUEST_INTERVAL_MS) {
        throw new BadRequestException('Please wait a minute before attempting this action again');
      }

      lastRequest.lastResetAt = currentTime;
      await this.resetPasswordLogsRepository.save(lastRequest);
    } else {
      const newLog = this.resetPasswordLogsRepository.create({ ip, lastResetAt: currentTime });
      await this.resetPasswordLogsRepository.save(newLog);
    }
  }

  @Cron(CronExpression.EVERY_30_MINUTES)
  async deleteOldLogs(): Promise<void> {
    const currentTime = new Date();
    const oneMinuteAgo = new Date(currentTime.getTime() - APP_CONSTANTS.EMAIL_REQUEST_INTERVAL_MS);
    await this.resetPasswordLogsRepository.deleteMany({
      lastResetAt: { $lt: oneMinuteAgo },
    });
  }

}