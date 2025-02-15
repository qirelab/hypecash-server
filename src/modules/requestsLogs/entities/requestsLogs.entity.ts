import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity('requestsLogs')
export class RequestsLogs {
  @ObjectIdColumn()
  id: ObjectId;

  @Column()
  ip: string;

  @Column()
  lastResetAt: Date;
}
