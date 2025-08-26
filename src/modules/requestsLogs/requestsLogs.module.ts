import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RequestsLogs } from './entities/requestsLogs.entity';
import { RequestsLogsService } from './requestsLogs.service';

@Module({
  imports: [TypeOrmModule.forFeature([RequestsLogs], 'postgres'), ScheduleModule.forRoot()],
  providers: [RequestsLogsService],
  exports: [RequestsLogsService],
})
export class RequestsLogsModule { }