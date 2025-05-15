import { Column } from 'typeorm';
import { Task } from '@/modules/task/entities/task.entity';

export class UserTask extends Task {
  @Column({ nullable: true })
  completionDate: Date;

  @Column({ default: false })
  rewardReceived: boolean;

  @Column({ default: 'not-started' })
  status: string;
}
