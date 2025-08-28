import { Entity, Column, PrimaryGeneratedColumn, Unique } from 'typeorm';

@Entity('referrals')
@Unique(['referrerUserUid', 'referredUserUid'])
export class Referral {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  referrerUserUid: string;

  @Column()
  referredUserUid: string;

  @Column({ default: 'active' })
  status: string;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;
}
