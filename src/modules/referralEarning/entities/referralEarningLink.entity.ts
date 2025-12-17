import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ReferralEarning } from './referralEarning.entity';
import { ReferralCommissionWithdrawal } from './referralCommissionWithdrawal.entity';

@Entity('referral_earning_links')
export class ReferralEarningLink {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  commissionWithdrawalId: string;

  @Column()
  earningId: string;

  @ManyToOne(() => ReferralCommissionWithdrawal, (withdrawal) => withdrawal.earningLinks)
  @JoinColumn({ name: 'commissionWithdrawalId' })
  commissionWithdrawal: ReferralCommissionWithdrawal;

  @ManyToOne(() => ReferralEarning)
  @JoinColumn({ name: 'earningId' })
  earning: ReferralEarning;
}


