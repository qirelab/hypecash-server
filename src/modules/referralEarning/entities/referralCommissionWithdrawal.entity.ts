import { Entity, Column, PrimaryGeneratedColumn, OneToMany } from 'typeorm';
import { ReferralEarningLink } from './referralEarningLink.entity';

@Entity('referral_commission_withdrawals')
export class ReferralCommissionWithdrawal {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  referrerUserUid: string;

  @Column('numeric')
  totalRawEarnings: number;

  @Column('numeric')
  tierPercentUsed: number;

  @Column('numeric')
  commissionReceived: number;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @OneToMany(() => ReferralEarningLink, (link) => link.commissionWithdrawal)
  earningLinks: ReferralEarningLink[];
}


