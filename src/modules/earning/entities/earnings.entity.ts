import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity('earnings')
export class Earning {
  @ObjectIdColumn()
  id: ObjectId;

  @Column()
  userId: string;

  @Column()
  taskId: string;

  @Column()
  rewardAmount: number;

  @Column({ default: new Date() })
  issuedAt: Date;
}
