import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';
import { Offer } from '@/modules/offer/entities/offer.entity';

@Entity('userTasks')
export class UserTask {
  @ObjectIdColumn()
  id: ObjectId;

  @ObjectIdColumn()
  userUid: string;

  @ObjectIdColumn()
  taskId: ObjectId;

  @Column({ default: 'in-progress' })
  status: string;

  @Column({ nullable: true })
  completionDate: Date;

  @Column({ default: false })
  rewardReceived: boolean;

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  @Column(type => Offer)
  offer: Offer;
}
