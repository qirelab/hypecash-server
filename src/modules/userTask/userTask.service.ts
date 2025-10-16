import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { Task } from '../task/entities/task.entity';
import { UserTask } from './entities/usertask.entity';
import { UserTaskStatusEnum } from './type/userTask.type';

@Injectable()
export class UserTaskService {
  constructor(
    @InjectRepository(UserTask, 'postgres')
    private readonly userTaskRepository: Repository<UserTask>,
  ) { }

  async createMany(userOfferId: string, tasks: Task[]): Promise<UserTask[]> {
    const userTasks = tasks.map((task) =>
      this.userTaskRepository.create({
        userOfferId,
        taskId: task.id,
        status: UserTaskStatusEnum.NotStarted,
        rewardReceived: false,
      }),
    );

    return await this.userTaskRepository.save(userTasks);
  }

  async updateStatusAndReward(
    userTaskId: string,
    newStatus: UserTaskStatusEnum,
    rewardReceived: boolean,
    manager?: EntityManager,
  ): Promise<UserTask> {
    const repo = manager ? manager.getRepository(UserTask) : this.userTaskRepository;
    const task = await repo.findOneBy({ id: userTaskId });

    if (!task) {
      throw new Error('');
    }

    task.status = newStatus;

    if (!task.completionDate && newStatus !== 'not-started') {
      task.completionDate = new Date();
    }

    if (!task.rewardReceived && rewardReceived) {
      task.rewardReceived = true;
    }

    return await repo.save(task);
  }

}
