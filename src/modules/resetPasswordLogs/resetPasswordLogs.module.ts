import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ResetPasswordLogs } from './entities/resetPasswordLogs.entity';
import { ResetPasswordLogsService } from './resetPasswordLogs.service';

@Module({
  imports: [TypeOrmModule.forFeature([ResetPasswordLogs]), ScheduleModule.forRoot()],
  providers: [ResetPasswordLogsService],
  exports: [ResetPasswordLogsService],
})
export class ResetPasswordLogsModule { }