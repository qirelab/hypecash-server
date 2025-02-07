import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { UserTask } from '@/modules/userTask/entities/usertask.entity';
import { Task } from './entities/task.entity';
import { TaskWithUserStatus } from './types/task.type';

@Injectable()
export class TaskService {
  constructor(
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>,
    @InjectRepository(UserTask)
    private readonly userTaskRepository: Repository<UserTask>,
  ) {}

  async create(taskData: Task): Promise<Task> {
    const exists = await this.findTaskByTaskId(taskData.taskId);
    if (exists) {
      return null;
    }
    const task = this.taskRepository.create(taskData);
    return await this.taskRepository.save(task);
  }

  async findTaskByTaskId(taskId: string): Promise<Task | null> {
    return this.taskRepository.findOne({ where: { taskId } });
  }

  async findTasksByOfferId(offerId: number): Promise<Task[] | null> {
    return this.taskRepository.find({ where: { offerId } });
  }

  async findTasksWithUserStatus(userUid: string, offerId: number): Promise<TaskWithUserStatus[]> {
    const tasks = await this.taskRepository.find({ where: { offerId } });
  
    const taskIds = tasks.map(task => task.id);
    const userTasks = await this.userTaskRepository.find({ 
      where: { userUid, taskId: In(taskIds) }
    });
  
    return tasks.map(task => {
      const userTask = userTasks.find(ut => ut.taskId.toString() === task.id.toString());
      return {
        id: task.id.toString(),
        price: task.price,
        description: task.description,
        status: userTask ? userTask.status : 'not-started',
      };
    });
  }
}
