import { Entity, ObjectIdColumn, Column } from 'typeorm';
import { ObjectId } from 'mongodb';

@Entity('balanceTransactions')
export class BalanceTransaction {
  @ObjectIdColumn()
  _id: ObjectId;

  @Column()
  userUid: string;

  @Column()
  amount: number;

  @Column()
  type: 'credit' | 'debit';

  @Column()
  reason: string;

  @Column({ nullable: true })
  relatedEntityId?: string;

  @Column()
  createdAt: Date;
}
