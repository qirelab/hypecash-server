import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn, Unique, OneToMany } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Offer } from '@/modules/offer/entities/offer.entity';
import { UserTask } from '@/modules/userTask/entities/usertask.entity';

@Entity('tasks')
@Unique(['offerId', 'taskId'])
export class Task {
  @PrimaryGeneratedColumn('uuid')
  @ApiProperty({ type: String })
  id: string;

  @Column()
  @ApiProperty()
  offerId: string;

  @Column()
  @ApiProperty()
  taskId: string;

  @ManyToOne(() => Offer, (offer) => offer.tasks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'offerId' })
  offer: Offer;

  @Column()
  @ApiProperty()
  price: number;

  @Column({ type: 'text' })
  @ApiProperty()
  description: string;

  @Column()
  @ApiProperty()
  position: number;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  updatedAt: Date;

  @OneToMany(() => UserTask, (userTask) => userTask.task)
  userTasks: UserTask[];
}
