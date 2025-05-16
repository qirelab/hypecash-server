import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';
import { Task } from '@/modules/task/entities/task.entity';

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

  @Column()
  popularity: number;

  @Column()
  gameUrl: string;

  @Column()
  countries: string[];

  @Column()
  tasks: Task[];

  @Column({ default: 'active' })
  status: string;
}
