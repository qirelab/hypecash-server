import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Task } from '@/modules/task/entities/task.entity';

@Entity('offers')
export class Offer {
  @ApiProperty({ type: String })
  @ObjectIdColumn()
  _id: ObjectId;

  @Column()
  @ApiProperty()
  gameId: number;

  @Column()
  @ApiProperty()
  name: string;

  @Column()
  @ApiProperty()
  price: number;

  @Column()
  @ApiProperty()
  image: string;

  @Column()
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

  @Column()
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

  @Column()
  @ApiProperty({ type: [String] })
  countries: string[];

  @Column()
  @ApiProperty({ type: () => [Task] })
  tasks: Task[];

  @Column({ default: 'active' })
  @ApiProperty({ default: 'active' })
  status: string;
}
