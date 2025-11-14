import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RequestsLogs } from './entities/requestsLogs.entity';
import { RequestsLogsService } from './requestsLogs.service';

@Module({
  imports: [TypeOrmModule.forFeature([RequestsLogs], 'postgres')],
  providers: [RequestsLogsService],
  exports: [RequestsLogsService],
})
export class RequestsLogsModule { }