import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { UserOffer } from '@/modules/userOffer/entities/userOffer.entity';
import { Task } from '@/modules/task/entities/task.entity';
import { UserTaskStatusEnum } from '../type/userTask.type';

@Entity('user_tasks')
export class UserTask {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userOfferId: string;

  @Column()
  taskId: string;

  @ApiProperty()
  @Column({ nullable: true })
  completionDate: Date;

  @ApiProperty()
  @Column({ default: false })
  rewardReceived: boolean;

  @ApiProperty()
  @Column({
    type: 'enum',
    enum: UserTaskStatusEnum,
    default: UserTaskStatusEnum.NotStarted,
  })
  status: UserTaskStatusEnum;

  @ManyToOne(() => UserOffer, (userOffer) => userOffer.userTasks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userOfferId' })
  userOffer: UserOffer;

  @ManyToOne(() => Task, { onDelete: 'CASCADE', eager: true })
  @JoinColumn({ name: 'taskId' })
  task: Task;
}
