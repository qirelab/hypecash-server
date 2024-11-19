import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity('referrals')
export class Referral {
  @ObjectIdColumn()
  id: ObjectId;

  @ObjectIdColumn()
  referrerUserId: ObjectId; 

  @ObjectIdColumn()
  referredUserId: ObjectId; 

  @Column()
  rewardAmount: number;

  @Column({ default: 'active' })
  status: string;

  @Column({ default: new Date() })
  createdAt: Date;
}
