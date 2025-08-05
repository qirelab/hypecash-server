import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity('balance_transactions')
export class BalanceTransaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userUid: string;

  @Column('numeric')
  amount: number;

  @Column()
  type: 'credit' | 'debit';

  @Column()
  reason: string;

  @Column({ nullable: true })
  relatedEntityId?: string;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;
}
