import { Entity, Column, PrimaryGeneratedColumn, OneToMany, Unique } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Task } from '@/modules/task/entities/task.entity';
import { UserOffer } from '@/modules/userOffer/entities/userOffer.entity';
import { OfferStatusEnum } from '@/modules/userOffer/types/userOffer.type';

@Entity('offers')
@Unique(['gameId', 'partner'])
export class Offer {
  @PrimaryGeneratedColumn('uuid')
  @ApiProperty({ type: String })
  id: string;

  @Column()
  @ApiProperty()
  gameId: string;

  @Column()
  @ApiProperty()
  name: string;

  @Column('decimal')
  @ApiProperty()
  price: number;

  @Column()
  @ApiProperty()
  image: string;

  @Column({ type: 'text' })
  @ApiProperty()
  description: string;

  @Column()
  @ApiProperty()
  isAndroid: boolean;

  @Column()
  @ApiProperty()
  isIos: boolean;

  @Column()
  @ApiProperty()
  isDesktop: boolean;

  @Column({ type: 'text' })
  @ApiProperty()
  requirements: string;

  @Column()
  @ApiProperty()
  partner: string;

  @Column()
  @ApiProperty()
  type: string;

  @Column()
  @ApiProperty()
  popularity: number;

  @Column()
  @ApiProperty()
  gameUrl: string;

  @Column('varchar', { array: true })
  @ApiProperty({ type: [String] })
  countries: string[];

  @ApiProperty({ type: () => [Task] })
  @OneToMany(() => Task, (task) => task.offer, { eager: true })
  tasks: Task[];

  @ApiProperty({ type: () => [UserOffer] })
  @OneToMany(() => UserOffer, (userOffer) => userOffer.offer)
  userOffers: UserOffer[];

  @Column({ default: OfferStatusEnum.Active })
  @ApiProperty({ default: OfferStatusEnum.Active })
  status: OfferStatusEnum;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  updatedAt: Date;
}