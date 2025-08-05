import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { LessThan, Repository } from 'typeorm';
import { APP_CONSTANTS } from '@/constants';
import { RequestsLogs } from './entities/requestsLogs.entity';

@Injectable()
export class RequestsLogsService {
  constructor(
    @InjectRepository(RequestsLogs, 'postgres')
    private readonly requestsLogsRepository: Repository<RequestsLogs>,
  ) { }

  async addLog(ip: string): Promise<RequestsLogs> {
    const log = this.requestsLogsRepository.create({ ip, lastResetAt: new Date() });
    return await this.requestsLogsRepository.save(log);
  }

  async findByIp(ip: string): Promise<RequestsLogs | null> {
    return await this.requestsLogsRepository.findOne({ where: { ip } });
  }

  async checkRequestRateLimit(ip: string, interval: number): Promise<boolean> {
    const lastRequest = await this.findByIp(ip);
    const currentTime = new Date();

    if (lastRequest) {
      const timeDifference = currentTime.getTime() - lastRequest.lastResetAt.getTime();

      if (timeDifference < interval) {
        return false;
      }

      lastRequest.lastResetAt = currentTime;
      await this.requestsLogsRepository.save(lastRequest);
    } else {
      const newLog = this.requestsLogsRepository.create({ ip, lastResetAt: currentTime });
      await this.requestsLogsRepository.save(newLog);
    }
    return true;
  }

  @Cron(CronExpression.EVERY_30_MINUTES)
  async deleteOldLogs(): Promise<void> {
    const currentTime = new Date();
    const oneMinuteAgo = new Date(currentTime.getTime() - APP_CONSTANTS.VERIFICATION_EMAIL_INTERVAL);

    await this.requestsLogsRepository.delete({
      lastResetAt: LessThan(oneMinuteAgo),
    });
  }

}