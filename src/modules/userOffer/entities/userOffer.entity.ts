import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';
import { Offer } from '@/modules/offer/entities/offer.entity';
import { TransactionTask } from '@/modules/transactionTask/entities/transactionTask.entity';
import { UserTask } from '@/modules/userTask/entities/usertask.entity';

@Entity('userOffers')
export class UserOffer {
  @ObjectIdColumn()
  id: ObjectId;

  @Column()
  userUid: string;

  @Column({ default: 'not-started' })
  status: string;

  @Column()
  offer: Offer;

  @Column()
  tasks: UserTask[];

  @Column()
  transactions: TransactionTask[];
}
