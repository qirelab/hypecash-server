import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { Task } from './entities/task.entity';

@Injectable()
export class TaskService {
  constructor(
    @InjectRepository(Task, 'postgres')
    private readonly taskRepository: Repository<Task>,
  ) { }

  async createOrUpdate(taskData: Partial<Task>): Promise<Task> {
    if (!taskData.taskId) {
      throw new Error('taskId is required');
    }
    if (!taskData.offerId) {
      throw new Error('offerId is required');
    }

    const existingTask = await this.taskRepository.findOne({
      where: {
        taskId: taskData.taskId,
        offerId: taskData.offerId,
      },
    });

    if (existingTask) {
      Object.assign(existingTask, taskData);
      return this.taskRepository.save(existingTask);
    }

    const newTask = this.taskRepository.create(taskData);
    return this.taskRepository.save(newTask);
  }

  async upsertMany(tasksData: Partial<Task>[], manager?: EntityManager): Promise<void> {
    const repo = manager ? manager.getRepository(Task) : this.taskRepository;
    await repo.upsert(tasksData, ['offerId', 'taskId']);
  }
}
