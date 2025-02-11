import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity('tasks')
export class Task {
  @ObjectIdColumn()
  id: ObjectId;

  @Column()
  taskId: string;

  @Column()
  offerId: number;

  @Column()
  price: number;

  @Column()
  description: string;
}
