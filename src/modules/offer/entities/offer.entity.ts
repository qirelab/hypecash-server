import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity('offers')
export class Offer {
  @ObjectIdColumn()
  id: ObjectId;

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
  type: string;

  @Column()
  gameUrl: string;
}
