import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserTask } from '@/modules/userTask/entities/usertask.entity';
import { TaskService } from './task.service';

@Module({
  imports: [TypeOrmModule.forFeature([UserTask])],
  providers: [TaskService],
  exports: [TaskService],
})
export class TaskModule { }
