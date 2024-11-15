import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity('userTasks')
export class UserTask {
  @ObjectIdColumn()
  id: ObjectId;

  @ObjectIdColumn()
  userId: ObjectId; 

  @ObjectIdColumn()
  taskId: ObjectId; 

  @Column({ default: 'in-progress' })
  status: string;

  @Column({ nullable: true })
  completionDate: Date;

  @Column({ default: false })
  rewardReceived: boolean;
}
