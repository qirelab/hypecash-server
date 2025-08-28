import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TaskService } from './task.service';
import { Task } from './entities/task.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Task], 'postgres')],
  providers: [TaskService],
  exports: [TaskService],
})
export class TaskModule { }
