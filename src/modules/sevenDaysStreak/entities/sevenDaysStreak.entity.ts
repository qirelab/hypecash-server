import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity('seven-days-streak')
export class SevenDaysStreak {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  userUid: string;

  @Column({ default: 1 })
  day: number;

  @Column({ default: 0 })
  balance: number;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  lastCheckedAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  lastCompletedAt: Date | null;
}
