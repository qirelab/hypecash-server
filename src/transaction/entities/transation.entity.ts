import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity('transactions')
export class Transaction {
  @ObjectIdColumn()
  id: ObjectId;

  @ObjectIdColumn()
  userId: ObjectId; 

  @Column()
  amount: number;

  @Column()
  transactionType: string;

  @Column({ default: 'pending' })
  status: string;

  @Column({ default: new Date() })
  createdAt: Date;
}
