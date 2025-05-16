import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';
import { User } from '@/modules/user/entities/user.entity';

@Entity('cashouts')
export class Cashout {
  @ObjectIdColumn()
  _id: ObjectId;

  @Column()
  amount: number;

  @Column()
  method: string;

  @Column()
  email: string;

  @Column()
  status: string;

  @Column()
  transactionId: string;

  @Column()
  completedAt: Date;

  @Column(() => User)
  user: User;
}
