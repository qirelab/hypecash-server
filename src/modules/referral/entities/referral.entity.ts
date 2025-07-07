import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity('referrals')
export class Referral {
  @ObjectIdColumn()
  id: ObjectId;

  @Column()
  referrerUserUid: string;

  @Column()
  referredUserUid: string;

  @Column({ default: 'active' })
  status: string;

  @Column({ default: new Date() })
  createdAt: Date;
}
