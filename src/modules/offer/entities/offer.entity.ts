import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity('offers')
export class Offer {
  @ObjectIdColumn()
  _id: ObjectId;

  @Column()
  gameId: number;

  @Column()
  name: string;

  @Column()
  price: number;

  @Column()
  image: string;

  @Column()
  description: string;

  @Column()
  isAndroid: boolean;

  @Column()
  isIos: boolean;

  @Column()
  isDesktop: boolean;

  @Column()
  requirements: string;

  @Column()
  partner: string;

  @Column()
  type: string;

  @Column({ default: 4.3 }) //TODO: It should be replaced after the logic is developed
  popularity: number;

  @Column()
  gameUrl: string;
}
