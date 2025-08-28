import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserTask } from '../userTask/entities/usertask.entity';
import { Task } from '../task/entities/task.entity';
import { UserTaskService } from './userTask.service';

@Module({
  imports: [TypeOrmModule.forFeature([UserTask, Task], 'postgres')],
  controllers: [],
  providers: [UserTaskService],
  exports: [UserTaskService],
})
export class UserTaskModule { }
