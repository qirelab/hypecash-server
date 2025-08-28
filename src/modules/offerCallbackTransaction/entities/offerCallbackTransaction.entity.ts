import { Entity, Column, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { OfferCallbackStatusEnum } from '../types/offerCallbackTransaction.type';

@Entity('offer_callback_transactions')
@Unique(['tranId', 'partner'])
export class OfferCallbackTransaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  tranId: string;

  @Column()
  userUid: string;

  @Column()
  gameId: string;

  @Column()
  taskId: string;

  @Column()
  taskState: string;

  @Column()
  partner: string;

  @Column()
  reward: number;

  @Column({ type: 'varchar' })
  status: OfferCallbackStatusEnum;

  @Column({ type: 'text', nullable: true })
  errorMessage?: string;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;
}