import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserTask } from '@/modules/userTask/entities/usertask.entity';
import { TaskService } from './task.service';
import { Task } from './entities/task.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Task, UserTask])],
  providers: [TaskService],
  exports: [TaskService],
})
export class TaskModule {}
