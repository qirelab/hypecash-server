import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity('reviews')
export class Review {
  @ObjectIdColumn()
  id: ObjectId;

  @Column()
  title: string;

  @Column()
  text: string;

  @Column()
  rating: number;

  @Column()
  author: string;

  @Column({ default: new Date() })
  date: Date;

  @Column()
  authorUrl: string;
}
