import { Offer } from '@/modules/offer/entities/offer.entity';
import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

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

  @Column(type => Offer)
  offer: Offer;
}
