import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity('referralEarning')
export class ReferralEarning {
  @ObjectIdColumn()
  _id: ObjectId;

  @Column()
  referredUserUid: string;

  @Column()
  referrerUserUid: string;

  @Column()
  type: 'credit' | 'debit';

  @Column()
  reason: string;

  @Column({ nullable: true })
  relatedEntityId?: string;

  @Column()
  amount: number;

  @Column()
  createdAt: Date;
}
