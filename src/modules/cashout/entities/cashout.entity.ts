import { User } from '@/modules/user/entities/user.entity';
import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity('cashouts')
export class Cashout {
  @ObjectIdColumn()
  id: ObjectId;

  @Column()
  userId: string;

  @Column()
  amount: number;

  @Column()
  method: string;

  @Column()
  completedAt: Date;

  @Column((type) => User)
  user: User;
}
