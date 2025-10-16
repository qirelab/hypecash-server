import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn, OneToMany, Unique } from 'typeorm';
import { Offer } from '@/modules/offer/entities/offer.entity';
import { UserTask } from '@/modules/userTask/entities/usertask.entity';
import { User } from '@/modules/user/entities/user.entity';
import { OfferStatusEnum } from '../types/userOffer.type';

@Entity('user_offers')
@Unique(['userUid', 'offerId'])
export class UserOffer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userUid: string;

  @Column()
  offerId: string;

  @Column({ default: OfferStatusEnum.InProgress })
  status: OfferStatusEnum;

  @ManyToOne(() => Offer, (offer) => offer.userOffers, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'offerId' })
  offer: Offer;

  @ManyToOne(() => User, (user) => user.userOffers, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userUid', referencedColumnName: 'uid' })
  user: User;

  @OneToMany(() => UserTask, (userTask) => userTask.userOffer, { eager: true })
  userTasks: UserTask[];

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;
}
