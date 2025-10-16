import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '@/modules/user/entities/user.entity';
import { BalanceChangeReasonEnum, BalanceChangeTypeEnum } from '../types/balanceTransaction.type';

@Entity('balance_transactions')
export class BalanceTransaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userUid: string;

  @Column('numeric')
  amount: number;

  @Column({ type: 'varchar' })
  type: BalanceChangeTypeEnum;

  @Column({ type: 'varchar' })
  reason: BalanceChangeReasonEnum;

  @Column({ type: 'text', nullable: true })
  reasonCustom?: string;

  @Column({ nullable: true })
  relatedEntityId?: string;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @ManyToOne(() => User, (user) => user.transactions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userUid', referencedColumnName: 'uid' })
  user: User;
}
