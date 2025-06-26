import { ApiProperty } from '@nestjs/swagger';
import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity('reviews')
export class Review {
  @ApiProperty({ type: String })
  @ObjectIdColumn()
  id: ObjectId;

  @ApiProperty()
  @Column()
  title: string;

  @ApiProperty()
  @Column()
  text: string;

  @ApiProperty()
  @Column()
  rating: number;

  @ApiProperty()
  @Column()
  author: string;

  @ApiProperty()
  @Column({ default: new Date() })
  date: Date;

  @ApiProperty()
  @Column()
  authorUrl: string;
}
