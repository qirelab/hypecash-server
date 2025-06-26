import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { User } from '@/modules/user/entities/user.entity';

@Entity('cashouts')
export class Cashout {
  @ApiProperty({ type: String })
  @ObjectIdColumn()
  _id: ObjectId;

  @ApiProperty()
  @Column()
  amount: number;

  @ApiProperty()
  @Column()
  method: string;

  @ApiProperty()
  @Column()
  email: string;

  @ApiProperty()
  @Column()
  status: string;

  @ApiProperty()
  @Column()
  transactionId: string;

  @ApiProperty()
  @Column()
  completedAt: Date;

  @ApiProperty()
  @Column(() => User)
  user: User;
}
