import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';
import { BalanceChangeReasonEnum, BalanceChangeTypeEnum } from '@/modules/balanceTransaction/types/balanceTransaction.type';

@Entity('referral_earnings')
export class ReferralEarning {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  referredUserUid: string;

  @Column()
  referrerUserUid: string;

  @Column({ type: 'varchar' })
  type: BalanceChangeTypeEnum;

  @Column({ type: 'varchar' })
  reason: BalanceChangeReasonEnum;

  @Column({ type: 'text', nullable: true })
  reasonCustom?: string;

  @Column({ nullable: true })
  relatedEntityId?: string;

  @Column('numeric')
  amount: number;

  @Column({ type: 'boolean', default: false })
  isWithdrawn: boolean;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;
}
