import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity('cashouts')
export class Cashout {
  @ObjectIdColumn()
  id: ObjectId;

  @ObjectIdColumn()
  userId: ObjectId;

  @Column()
  amount: number;

  @Column()
  method: string;

  @Column()
  completedAt: Date;
}
