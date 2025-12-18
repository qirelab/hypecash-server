import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';
import { BalanceChangeReasonEnum, BalanceChangeTypeEnum } from '@/modules/balanceTransaction/types/balanceTransaction.type';

@Entity('referral_earnings')
export class ReferralEarning {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'referred_user_uid' })
  referredUserUid: string;

  @Column({ name: 'referrer_user_uid' })
  referrerUserUid: string;

  @Column({ type: 'varchar' })
  type: BalanceChangeTypeEnum;

  @Column({ type: 'varchar' })
  reason: BalanceChangeReasonEnum;

  @Column({ type: 'text', nullable: true, name: 'reason_custom' })
  reasonCustom?: string;

  @Column({ nullable: true, name: 'related_entity_id' })
  relatedEntityId?: string;

  @Column('numeric')
  amount: number;

  @Column({ type: 'boolean', default: false, name: 'is_withdrawn' })
  isWithdrawn: boolean;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', name: 'created_at' })
  createdAt: Date;
}
