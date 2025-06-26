import { ApiProperty } from '@nestjs/swagger';
import { Column } from 'typeorm';

export class Task {
  @ApiProperty()
  @Column()
  id: string;

  @ApiProperty()
  @Column()
  offerId: number;

  @ApiProperty()
  @Column()
  price: number;

  @ApiProperty()
  @Column()
  description: string;
}
