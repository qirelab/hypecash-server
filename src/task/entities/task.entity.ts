import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity('tasks')
export class Task {
  @ObjectIdColumn()
  id: ObjectId;

  @Column()
  title: string;

  @Column()
  description: string;

  @Column()
  rewardAmount: number;

  @Column()
  taskType: string;

  @ObjectIdColumn()
  taskProviderId: ObjectId; 

  @Column({ default: 'active' })
  status: string;

  @Column({ default: new Date() })
  createdAt: Date;

  @Column({ nullable: true })
  expiresAt: Date;
}
