import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity('rewards')
export class Reward {
  @ObjectIdColumn()
  id: ObjectId;

  @ObjectIdColumn()
  userId: ObjectId; 

  @ObjectIdColumn()
  taskId: ObjectId;

  @Column()
  rewardAmount: number;

  @Column({ default: new Date() })
  issuedAt: Date;
}
